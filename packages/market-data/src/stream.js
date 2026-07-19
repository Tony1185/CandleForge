const DEFAULT_RECONNECT_POLICY = Object.freeze({
  baseDelayMs: 1_000,
  maxDelayMs: 10_000,
  maxReconnectAttempts: 5
});

/** @typedef {'binance' | 'okx'} Exchange */
/** @typedef {{ exchange: Exchange, url: string, subscribeMessage: string | null }} PublicCandleStreamRequest */
/** @typedef {{ addEventListener: (type: string, listener: (event: unknown) => void) => void, send: (data: string) => void, close: () => void }} PublicSocket */
/** @typedef {'connecting' | 'live' | 'stale' | 'reconnecting' | 'failed' | 'closed'} StreamState */

/**
 * Validates the only public stream routes this product may open. The OKX subscription
 * payload is also constrained to a public candle channel for a USDT swap.
 * @param {PublicCandleStreamRequest} request
 */
export function assertPublicCandleStreamRequest(request) {
  const url = new URL(request.url);
  if (request.exchange === 'binance') {
    if (
      url.protocol !== 'wss:' ||
      url.origin !== 'wss://fstream.binance.com' ||
      !/^\/ws\/[a-z0-9]+@kline_[1-9][0-9]*[mhdwM]$/.test(url.pathname) ||
      request.subscribeMessage !== null
    ) {
      throw new Error('Public stream rejects Binance subscription.');
    }
    return;
  }

  if (
    url.protocol !== 'wss:' ||
    url.origin !== 'wss://ws.okx.com:8443' ||
    url.pathname !== '/ws/v5/public' ||
    !isPublicOkxCandleSubscription(request.subscribeMessage)
  ) {
    throw new Error('Public stream rejects OKX subscription.');
  }
}

/**
 * Creates an inert stream boundary. A socket factory must be injected and no socket is
 * created until `subscribe` is called explicitly.
 * @param {{ createSocket?: (url: string) => PublicSocket, schedule?: (callback: () => void, delayMs: number) => unknown, cancelSchedule?: (handle: unknown) => void }} dependencies
 */
export function createPublicCandleStream(dependencies) {
  const createSocket = dependencies?.createSocket;
  if (typeof createSocket !== 'function') {
    throw new Error('Public candle stream requires an injected socket factory.');
  }
  /** @type {(url: string) => PublicSocket} */
  const validatedCreateSocket = createSocket;
  const schedule = dependencies.schedule ?? ((callback, delayMs) => setTimeout(callback, delayMs));
  const cancelSchedule =
    dependencies.cancelSchedule ?? /** @type {(handle: unknown) => void} */ (clearTimeout);

  /**
   * @param {PublicCandleStreamRequest} request
   * @param {{ onState?: (state: StreamState, details?: { delayMs?: number, reconnected?: boolean, cause?: unknown }) => void, onMessage?: (message: unknown) => void, onError?: (error: unknown) => void }} callbacks
   * @param {Partial<typeof DEFAULT_RECONNECT_POLICY>} [policy]
   */
  function subscribe(request, callbacks = {}, policy = {}) {
    assertPublicCandleStreamRequest(request);
    const effectivePolicy = { ...DEFAULT_RECONNECT_POLICY, ...policy };
    /** @type {PublicSocket | null} */
    let socket = null;
    /** @type {unknown} */
    let reconnectHandle = null;
    let reconnectAttempts = 0;
    let closed = false;

    /** @param {unknown} cause */
    function disconnect(cause) {
      if (closed) return;
      callbacks.onState?.('stale', { cause });
      if (reconnectAttempts >= effectivePolicy.maxReconnectAttempts) {
        callbacks.onState?.('failed', { cause });
        return;
      }
      const delayMs = reconnectDelayMs(reconnectAttempts + 1, effectivePolicy);
      reconnectAttempts += 1;
      callbacks.onState?.('reconnecting', { delayMs, cause });
      reconnectHandle = schedule(connect, delayMs);
    }

    function connect() {
      if (closed) return;
      callbacks.onState?.(reconnectAttempts === 0 ? 'connecting' : 'reconnecting');
      /** @type {PublicSocket} */
      let nextSocket;
      try {
        nextSocket = validatedCreateSocket(request.url);
      } catch (error) {
        callbacks.onError?.(error);
        disconnect(error);
        return;
      }
      socket = nextSocket;
      nextSocket.addEventListener('open', () => {
        if (closed || socket !== nextSocket) return;
        if (request.subscribeMessage) nextSocket.send(request.subscribeMessage);
        const reconnected = reconnectAttempts > 0;
        reconnectAttempts = 0;
        callbacks.onState?.('live', { reconnected });
      });
      nextSocket.addEventListener('message', (event) => {
        if (closed || socket !== nextSocket) return;
        const payload = /** @type {{ data?: unknown }} */ (event);
        callbacks.onMessage?.(payload.data);
      });
      nextSocket.addEventListener('error', (event) => {
        if (closed || socket !== nextSocket) return;
        callbacks.onError?.(event);
      });
      nextSocket.addEventListener('close', (event) => {
        if (closed || socket !== nextSocket) return;
        socket = null;
        disconnect(event);
      });
    }

    connect();
    return Object.freeze({
      reconnect() {
        if (closed) return;
        if (reconnectHandle !== null) {
          cancelSchedule(reconnectHandle);
          reconnectHandle = null;
        }
        const currentSocket = socket;
        socket = null;
        currentSocket?.close();
        disconnect(new Error('Public candle stream marked stale.'));
      },
      close() {
        if (closed) return;
        closed = true;
        if (reconnectHandle !== null) cancelSchedule(reconnectHandle);
        socket?.close();
        callbacks.onState?.('closed');
      }
    });
  }

  return Object.freeze({ subscribe });
}

/** @param {number} attempt @param {{ baseDelayMs: number, maxDelayMs: number }} policy */
export function reconnectDelayMs(attempt, policy = DEFAULT_RECONNECT_POLICY) {
  return Math.min(policy.baseDelayMs * 2 ** (attempt - 1), policy.maxDelayMs);
}

/** @param {string | null} message */
function isPublicOkxCandleSubscription(message) {
  if (!message) return false;
  try {
    const payload = /** @type {{ op?: unknown, args?: unknown }} */ (JSON.parse(message));
    if (payload.op !== 'subscribe' || !Array.isArray(payload.args) || payload.args.length !== 1) {
      return false;
    }
    const argument = /** @type {{ channel?: unknown, instId?: unknown }} */ (payload.args[0]);
    return (
      typeof argument.channel === 'string' &&
      argument.channel.startsWith('candle') &&
      typeof argument.instId === 'string' &&
      /^[A-Z]+-USDT-SWAP$/.test(argument.instId)
    );
  } catch {
    return false;
  }
}
