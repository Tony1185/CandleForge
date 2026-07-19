const DEFAULT_TIMEOUT_MS = 15_000;
const DEFAULT_RETRY_POLICY = Object.freeze({
  baseDelayMs: 500,
  maxDelayMs: 10_000,
  maxAttempts: 3
});
const APPROVED_PUBLIC_HOSTS = new Set(['fapi.binance.com', 'www.okx.com']);
const APPROVED_PUBLIC_PATHS = new Map([
  ['fapi.binance.com', new Set(['/fapi/v1/klines', '/fapi/v1/exchangeInfo'])],
  ['www.okx.com', new Set(['/api/v5/market/candles', '/api/v5/public/instruments'])]
]);
const RESTRICTED_HEADER_NAMES = new Set([
  'authorization',
  'x-mbx-apikey',
  'ok-access-key',
  'ok-access-passphrase',
  'ok-access-sign',
  'ok-access-timestamp'
]);

/** @typedef {{ url: string, method?: string, headers?: Record<string, string>, signal?: AbortSignal, timeoutMs?: number }} ReadOnlyRequest */
/** @typedef {{ status: number, headers?: Record<string, string>, body: unknown }} TransportResponse */
/** @typedef {{ status?: number | null, retryable?: boolean, retryAfterMs?: number | null }} RetryableError */
/** @typedef {(request: ReadOnlyRequest & { method: 'GET', signal: AbortSignal }) => Promise<TransportResponse>} TransportExecutor */

export class MarketDataTransportError extends Error {
  /** @param {string} message @param {{ status?: number, retryable?: boolean, retryAfterMs?: number | null, cause?: unknown }} details */
  constructor(message, details = {}) {
    super(message, { cause: details.cause });
    this.name = 'MarketDataTransportError';
    this.status = details.status ?? null;
    this.retryable = details.retryable ?? false;
    this.retryAfterMs = details.retryAfterMs ?? null;
  }
}

/**
 * Creates a transport that cannot make a request until an adapter injects an executor.
 * The boundary permits only public HTTPS GET requests and never accepts credential headers.
 * @param {{ execute?: TransportExecutor, sleep?: (delayMs: number, signal?: AbortSignal) => Promise<void> }} dependencies
 */
export function createReadOnlyTransport(dependencies) {
  const execute = dependencies?.execute;
  if (typeof execute !== 'function') {
    throw new Error('Read-only transport requires an injected executor.');
  }
  /** @type {TransportExecutor} */
  const validatedExecute = execute;
  const sleep = dependencies.sleep ?? abortableDelay;

  /** @param {ReadOnlyRequest} request */
  async function request(request) {
    assertReadOnlyRequest(request);
    const abortContext = createAbortContext(
      request.signal,
      request.timeoutMs ?? DEFAULT_TIMEOUT_MS
    );
    try {
      const response = await validatedExecute({
        ...request,
        method: 'GET',
        signal: abortContext.signal
      });
      if (abortContext.signal.aborted) throw abortContext.signal.reason;
      if (response.status < 200 || response.status >= 300) throw responseError(response);
      return response;
    } finally {
      abortContext.cleanup();
    }
  }

  /** @param {ReadOnlyRequest} requestData @param {Partial<typeof DEFAULT_RETRY_POLICY>} policy */
  async function requestWithRetry(requestData, policy = {}) {
    const effectivePolicy = { ...DEFAULT_RETRY_POLICY, ...policy };
    for (let attempt = 1; attempt <= effectivePolicy.maxAttempts; attempt += 1) {
      try {
        return await request(requestData);
      } catch (error) {
        if (
          !(error instanceof MarketDataTransportError) ||
          !shouldRetry(error, attempt, effectivePolicy) ||
          requestData.signal?.aborted
        ) {
          throw error;
        }
        await sleep(retryDelayMs(error, attempt, effectivePolicy), requestData.signal);
      }
    }
    throw new Error('Unreachable retry state.');
  }

  return Object.freeze({ request, requestWithRetry });
}

/** @param {ReadOnlyRequest} request */
export function assertReadOnlyRequest(request) {
  if (request.method && request.method !== 'GET') {
    throw new Error(`Read-only transport rejects ${request.method} requests.`);
  }
  const url = new URL(request.url);
  if (
    url.protocol !== 'https:' ||
    !APPROVED_PUBLIC_HOSTS.has(url.hostname) ||
    !APPROVED_PUBLIC_PATHS.get(url.hostname)?.has(url.pathname)
  ) {
    throw new Error(`Read-only transport rejects destination: ${url.origin}.`);
  }
  for (const name of Object.keys(request.headers ?? {})) {
    if (RESTRICTED_HEADER_NAMES.has(name.toLowerCase())) {
      throw new Error(`Read-only transport rejects credential header: ${name}.`);
    }
  }
}

/**
 * Builds an opt-in JSON executor for the approved public endpoints. The caller must
 * explicitly inject it into createReadOnlyTransport; the transport has no default network path.
 * @param {typeof fetch} fetchImplementation
 * @returns {TransportExecutor}
 */
export function createJsonFetchExecutor(fetchImplementation) {
  if (typeof fetchImplementation !== 'function') {
    throw new Error('Public market-data fetch executor requires fetch.');
  }

  return async ({ url, method, headers, signal }) => {
    assertReadOnlyRequest({ url, method, headers });
    const response = await fetchImplementation(url, {
      method,
      headers,
      signal,
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      cache: 'no-store'
    });
    /** @type {Record<string, string>} */
    const responseHeaders = {};
    response.headers.forEach((value, name) => {
      responseHeaders[name.toLowerCase()] = value;
    });

    return { status: response.status, headers: responseHeaders, body: await response.json() };
  };
}

/** @param {MarketDataTransportError} error @param {number} attempt @param {{ maxAttempts: number }} policy */
function shouldRetry(error, attempt, policy) {
  return (
    error instanceof MarketDataTransportError && error.retryable && attempt < policy.maxAttempts
  );
}

/** @param {RetryableError} error @param {number} attempt @param {{ baseDelayMs: number, maxDelayMs: number }} policy */
export function retryDelayMs(error, attempt, policy = DEFAULT_RETRY_POLICY) {
  if (error.retryAfterMs !== null && error.retryAfterMs !== undefined) return error.retryAfterMs;
  return Math.min(policy.baseDelayMs * 2 ** (attempt - 1), policy.maxDelayMs);
}

/** @param {TransportResponse} response */
function responseError(response) {
  const retryAfterHeader = response.headers?.['retry-after'];
  const retryAfterMs = retryAfterHeader ? Number(retryAfterHeader) * 1000 : null;
  return new MarketDataTransportError(
    `Public market-data request failed with status ${response.status}.`,
    {
      status: response.status,
      retryable: response.status === 429 || response.status >= 500,
      retryAfterMs: Number.isFinite(retryAfterMs) ? retryAfterMs : null
    }
  );
}

/** @param {AbortSignal | undefined} externalSignal @param {number} timeoutMs */
function createAbortContext(externalSignal, timeoutMs) {
  const controller = new AbortController();
  const onAbort = () =>
    controller.abort(externalSignal?.reason ?? abortError('Request cancelled.'));
  if (externalSignal?.aborted) onAbort();
  externalSignal?.addEventListener('abort', onAbort, { once: true });
  const timeout = setTimeout(
    () => controller.abort(abortError('Public market-data request timed out.')),
    timeoutMs
  );

  return {
    signal: controller.signal,
    cleanup() {
      clearTimeout(timeout);
      externalSignal?.removeEventListener('abort', onAbort);
    }
  };
}

/** @param {string} message */
function abortError(message) {
  const error = new Error(message);
  error.name = 'AbortError';
  return error;
}

/** @param {number} delayMs @param {AbortSignal | undefined} signal */
function abortableDelay(delayMs, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason ?? abortError('Retry cancelled.'));
    const timeout = setTimeout(() => {
      cleanup();
      resolve(undefined);
    }, delayMs);
    const onAbort = () => {
      clearTimeout(timeout);
      cleanup();
      reject(signal?.reason ?? abortError('Retry cancelled.'));
    };
    function cleanup() {
      signal?.removeEventListener('abort', onAbort);
    }
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}
