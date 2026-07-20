import { assertCandle } from './contracts.js';
import { aggregateCandles } from './aggregation.js';
import { nextHistoricalCursor, previousHistoricalCursor } from './historical.js';
import { normalizeCandleBatch } from './quality.js';
import { getTimeframeCapability } from './timeframes.js';

/** @typedef {import('./contracts.js').Candle} Candle */
/** @typedef {'binance' | 'okx'} Exchange */
/** @typedef {{ symbol: string, baseAsset: string, quoteAsset: string, marginAsset: string, contractType: string, pricePrecision: number, quantityPrecision: number, filters: Array<{ filterType: string, tickSize?: string, stepSize?: string, minQty?: string }>, status: string }} BinanceInstrumentSource */
/** @typedef {{ instId: string, instType: string, ctType: string, ctVal: string, ctValCcy: string, settleCcy: string, tickSz: string, lotSz: string, minSz: string, state: string }} OkxInstrumentSource */

const DATA_SOURCES = Object.freeze({
  binance: 'binance-public-usdm',
  okx: 'okx-public-swap'
});

/**
 * @param {BinanceInstrumentSource} source
 */
export function parseBinanceInstrument(source) {
  const priceFilter = source.filters.find((filter) => filter.filterType === 'PRICE_FILTER');
  const lotSize = source.filters.find((filter) => filter.filterType === 'LOT_SIZE');
  if (!priceFilter?.tickSize || !lotSize?.stepSize || !lotSize.minQty) {
    throw new Error(`Binance instrument ${source.symbol} is missing precision filters.`);
  }

  return {
    exchange: 'binance',
    market: 'usdt_perpetual',
    base: source.baseAsset,
    quote: source.quoteAsset,
    settlement: source.marginAsset,
    contractType: source.contractType.toLowerCase(),
    nativeId: source.symbol,
    normalizedId: `${source.baseAsset}-${source.quoteAsset}-PERP`,
    pricePrecision: source.pricePrecision,
    quantityPrecision: source.quantityPrecision,
    tickSize: priceFilter.tickSize,
    quantityStep: lotSize.stepSize,
    minimumQuantity: lotSize.minQty,
    contractValue: '1',
    active: source.status === 'TRADING'
  };
}

/**
 * @param {OkxInstrumentSource} source
 */
export function parseOkxInstrument(source) {
  const [base, quote] = source.instId.split('-');
  if (!base || !quote || source.instType !== 'SWAP' || source.ctType !== 'linear') {
    throw new Error(`Unsupported OKX instrument: ${source.instId}.`);
  }

  return {
    exchange: 'okx',
    market: 'usdt_swap',
    base,
    quote,
    settlement: source.settleCcy,
    contractType: source.ctType,
    nativeId: source.instId,
    normalizedId: `${base}-${quote}-PERP`,
    pricePrecision: decimalPlaces(source.tickSz),
    quantityPrecision: decimalPlaces(source.lotSz),
    tickSize: source.tickSz,
    quantityStep: source.lotSz,
    minimumQuantity: source.minSz,
    contractValue: source.ctVal,
    active: source.state === 'live'
  };
}

/** @param {string} value */
function decimalPlaces(value) {
  const fraction = value.split('.')[1];
  return fraction?.length ?? 0;
}

/**
 * @param {Exchange} exchange
 * @param {{ normalizedInstrument: string, timeframe: string, startTimeUtcMs?: number, endTimeUtcMs?: number, beforeOpenTimeUtcMs?: number, limit?: number }} request
 */
export function buildHistoricalCandleRequest(exchange, request) {
  if (
    request.beforeOpenTimeUtcMs !== undefined &&
    (!Number.isSafeInteger(request.beforeOpenTimeUtcMs) || request.beforeOpenTimeUtcMs < 0)
  ) {
    throw new Error('Historical cursor must be a non-negative UTC millisecond timestamp.');
  }
  const capability = getTimeframeCapability(exchange, request.timeframe);
  if (capability.classification !== 'native' || !capability.nativeValue) {
    throw new Error(`Timeframe ${request.timeframe} is not native for ${exchange}.`);
  }
  const nativeInstrument = toNativeInstrument(exchange, request.normalizedInstrument);
  const url = new URL(
    exchange === 'binance'
      ? 'https://fapi.binance.com/fapi/v1/klines'
      : 'https://www.okx.com/api/v5/market/candles'
  );

  if (exchange === 'binance') {
    url.searchParams.set('symbol', nativeInstrument);
    url.searchParams.set('interval', capability.nativeValue);
    if (request.startTimeUtcMs !== undefined)
      url.searchParams.set('startTime', String(request.startTimeUtcMs));
    if (request.beforeOpenTimeUtcMs !== undefined)
      url.searchParams.set('endTime', String(request.beforeOpenTimeUtcMs));
    else if (request.endTimeUtcMs !== undefined)
      url.searchParams.set('endTime', String(request.endTimeUtcMs));
  } else {
    url.searchParams.set('instId', nativeInstrument);
    url.searchParams.set('bar', capability.nativeValue);
    if (request.beforeOpenTimeUtcMs !== undefined)
      url.searchParams.set('after', String(request.beforeOpenTimeUtcMs));
    else if (request.startTimeUtcMs !== undefined)
      url.searchParams.set('after', String(request.startTimeUtcMs));
    if (request.endTimeUtcMs !== undefined)
      url.searchParams.set('before', String(request.endTimeUtcMs));
  }
  if (request.limit !== undefined) url.searchParams.set('limit', String(request.limit));

  return {
    exchange,
    url: url.toString(),
    pagination:
      request.beforeOpenTimeUtcMs !== undefined
        ? 'older_than_open_time'
        : exchange === 'binance'
          ? 'ascending_time'
          : 'cursor_time'
  };
}

/** @param {Exchange} exchange */
export function buildPublicInstrumentRequest(exchange) {
  const url = new URL(
    exchange === 'binance'
      ? 'https://fapi.binance.com/fapi/v1/exchangeInfo'
      : 'https://www.okx.com/api/v5/public/instruments'
  );
  if (exchange === 'okx') url.searchParams.set('instType', 'SWAP');
  return { exchange, url: url.toString() };
}

/**
 * Builds a public candle stream subscription. Locally aggregated timeframes subscribe
 * to their verified native source timeframe and are aggregated after reconciliation.
 * @param {Exchange} exchange
 * @param {{ normalizedInstrument: string, timeframe: string }} request
 */
export function buildPublicCandleStreamRequest(exchange, request) {
  const capability = getTimeframeCapability(exchange, request.timeframe);
  if (capability.classification === 'unsupported') {
    throw new Error(`Unsupported timeframe ${request.timeframe} for ${exchange}.`);
  }
  const sourceTimeframe =
    capability.classification === 'locally_aggregated'
      ? capability.aggregationSource
      : request.timeframe;
  if (!sourceTimeframe) throw new Error(`Missing aggregation source for ${request.timeframe}.`);
  const sourceCapability = getTimeframeCapability(exchange, sourceTimeframe);
  if (!sourceCapability.nativeValue)
    throw new Error(`Timeframe ${sourceTimeframe} is not native for ${exchange}.`);
  const nativeInstrument = toNativeInstrument(exchange, request.normalizedInstrument);

  if (exchange === 'binance') {
    return {
      exchange,
      sourceTimeframe,
      url: `wss://fstream.binance.com/ws/${nativeInstrument.toLowerCase()}@kline_${sourceCapability.nativeValue}`,
      subscribeMessage: null
    };
  }

  return {
    exchange,
    sourceTimeframe,
    url: 'wss://ws.okx.com:8443/ws/v5/public',
    subscribeMessage: JSON.stringify({
      op: 'subscribe',
      args: [{ channel: `candle${sourceCapability.nativeValue}`, instId: nativeInstrument }]
    })
  };
}

/**
 * Loads verified public USDT perpetual/swap contracts through the injected transport.
 * Inactive instruments are retained so the UI can block selection before candle loading.
 * @param {{ requestWithRetry: (request: { url: string, signal?: AbortSignal, timeoutMs?: number }) => Promise<{ body: unknown }> }} transport
 * @param {Exchange} exchange
 * @param {{ signal?: AbortSignal, timeoutMs?: number }} [request]
 */
export async function loadPublicInstruments(transport, exchange, request = {}) {
  if (typeof transport?.requestWithRetry !== 'function') {
    throw new Error('Public instrument loading requires a read-only transport.');
  }
  const providerRequest = buildPublicInstrumentRequest(exchange);
  const response = await transport.requestWithRetry({
    url: providerRequest.url,
    signal: request.signal,
    timeoutMs: request.timeoutMs
  });
  const instruments =
    exchange === 'binance'
      ? binanceInstrumentRows(response.body)
          .filter((source) => source.quoteAsset === 'USDT' && source.contractType === 'PERPETUAL')
          .map(parseBinanceInstrument)
      : okxInstrumentRows(response.body)
          .filter((source) => source.settleCcy === 'USDT')
          .map(parseOkxInstrument);

  return {
    providerRequest,
    instruments: instruments.sort((left, right) =>
      left.normalizedId.localeCompare(right.normalizedId)
    )
  };
}

/**
 * Loads one public historical candle page through the injected read-only transport.
 * It performs no request until the caller supplies an executor-backed transport.
 * @param {{ requestWithRetry: (request: { url: string, signal?: AbortSignal, timeoutMs?: number }) => Promise<{ body: unknown }> }} transport
 * @param {Exchange} exchange
 * @param {{ normalizedInstrument: string, timeframe: string, startTimeUtcMs?: number, endTimeUtcMs?: number, beforeOpenTimeUtcMs?: number, limit?: number, signal?: AbortSignal, timeoutMs?: number, nowUtcMs?: number }} request
 */
export async function loadHistoricalCandles(transport, exchange, request) {
  if (typeof transport?.requestWithRetry !== 'function') {
    throw new Error('Historical candle loading requires a read-only transport.');
  }
  const capability = getTimeframeCapability(exchange, request.timeframe);
  if (capability.classification === 'unsupported') {
    throw new Error(`Unsupported timeframe ${request.timeframe} for ${exchange}.`);
  }
  const sourceTimeframe =
    capability.classification === 'locally_aggregated'
      ? capability.aggregationSource
      : request.timeframe;
  if (!sourceTimeframe) throw new Error(`Missing aggregation source for ${request.timeframe}.`);

  const providerRequest = buildHistoricalCandleRequest(exchange, {
    ...request,
    timeframe: sourceTimeframe
  });
  const response = await transport.requestWithRetry({
    url: providerRequest.url,
    signal: request.signal,
    timeoutMs: request.timeoutMs
  });
  const rows = providerCandleRows(exchange, response.body);
  const nowUtcMs = request.nowUtcMs ?? Date.now();
  const parsed = rows.map((row) =>
    exchange === 'binance'
      ? parseBinanceKline(row, {
          normalizedInstrument: request.normalizedInstrument,
          timeframe: sourceTimeframe,
          isComplete: Number(row[6]) < nowUtcMs
        })
      : parseOkxCandle(stringRow(row), {
          normalizedInstrument: request.normalizedInstrument,
          timeframe: sourceTimeframe
        })
  );
  // OKX documents reverse-chronological REST pages; normalize both providers to ascending UTC order.
  const normalized = normalizeCandleBatch(exchange === 'okx' ? parsed.reverse() : parsed);
  const candles =
    capability.classification === 'locally_aggregated'
      ? aggregateCandles(
          normalized.candles.filter((candle) => candle.isComplete),
          request.timeframe
        )
      : normalized.candles;

  return {
    providerRequest,
    sourceCandles: normalized.candles,
    candles,
    issues: normalized.issues,
    cursor: nextHistoricalCursor(exchange, normalized.candles),
    previousCursor: previousHistoricalCursor(exchange, normalized.candles)
  };
}

/** @param {Exchange} exchange @param {string} normalizedInstrument */
function toNativeInstrument(exchange, normalizedInstrument) {
  const match = /^([A-Z0-9]+)-USDT-PERP$/.exec(normalizedInstrument);
  if (!match) throw new Error(`Unsupported normalized instrument: ${normalizedInstrument}.`);
  return exchange === 'binance' ? `${match[1]}USDT` : `${match[1]}-USDT-SWAP`;
}

/** @param {unknown} body @returns {BinanceInstrumentSource[]} */
function binanceInstrumentRows(body) {
  if (!body || typeof body !== 'object')
    throw new Error('Binance instrument response must be an object.');
  const payload = /** @type {{ symbols?: unknown }} */ (body);
  if (!Array.isArray(payload.symbols))
    throw new Error('Binance instrument response is missing symbols.');
  return /** @type {BinanceInstrumentSource[]} */ (payload.symbols);
}

/** @param {unknown} body @returns {OkxInstrumentSource[]} */
function okxInstrumentRows(body) {
  if (!body || typeof body !== 'object')
    throw new Error('OKX instrument response must be an object.');
  const payload = /** @type {{ code?: unknown, msg?: unknown, data?: unknown }} */ (body);
  if (payload.code !== '0') {
    throw new Error(
      `OKX instrument request failed: ${typeof payload.msg === 'string' ? payload.msg : 'unknown error'}.`
    );
  }
  if (!Array.isArray(payload.data)) throw new Error('OKX instrument response is missing data.');
  return /** @type {OkxInstrumentSource[]} */ (payload.data);
}

/** @param {Exchange} exchange @param {unknown} body @returns {unknown[][]} */
function providerCandleRows(exchange, body) {
  if (exchange === 'binance') {
    if (!Array.isArray(body)) throw new Error('Binance candle response must be an array.');
    return body.map(arrayRow);
  }
  if (!body || typeof body !== 'object') throw new Error('OKX candle response must be an object.');
  const payload = /** @type {{ code?: unknown, msg?: unknown, data?: unknown }} */ (body);
  if (payload.code !== '0') {
    throw new Error(
      `OKX candle request failed: ${typeof payload.msg === 'string' ? payload.msg : 'unknown error'}.`
    );
  }
  if (!Array.isArray(payload.data)) throw new Error('OKX candle response is missing data.');
  return payload.data.map(arrayRow);
}

/** @param {unknown} row @returns {unknown[]} */
function arrayRow(row) {
  if (!Array.isArray(row)) throw new Error('Provider candle row must be an array.');
  return row;
}

/** @param {unknown[]} row @returns {string[]} */
function stringRow(row) {
  if (!row.every((value) => typeof value === 'string')) {
    throw new Error('OKX candle row must contain only strings.');
  }
  return /** @type {string[]} */ (row);
}

/**
 * Parses one public provider stream message into source-scoped normalized candles.
 * Subscription acknowledgements and unrelated messages produce an empty update batch.
 * @param {Exchange} exchange
 * @param {unknown} rawMessage
 * @param {{ normalizedInstrument: string, timeframe: string }} context
 * @returns {Candle[]}
 */
export function parsePublicCandleStreamMessage(exchange, rawMessage, context) {
  const message = typeof rawMessage === 'string' ? JSON.parse(rawMessage) : rawMessage;
  if (!message || typeof message !== 'object')
    throw new Error('Public stream message must be an object.');

  if (exchange === 'binance') {
    const payload = /** @type {{ e?: unknown, k?: unknown }} */ (message);
    if (payload.e !== 'kline' || !payload.k || typeof payload.k !== 'object') return [];
    const kline =
      /** @type {{ t?: unknown, T?: unknown, o?: unknown, h?: unknown, l?: unknown, c?: unknown, v?: unknown, x?: unknown }} */ (
        payload.k
      );
    return [
      parseBinanceKline([kline.t, kline.o, kline.h, kline.l, kline.c, kline.v, kline.T], {
        normalizedInstrument: context.normalizedInstrument,
        timeframe: context.timeframe,
        isComplete: kline.x === true
      })
    ];
  }

  const payload = /** @type {{ data?: unknown }} */ (message);
  if (!Array.isArray(payload.data)) return [];
  return payload.data.map((row) =>
    parseOkxCandle(stringRow(arrayRow(row)), {
      normalizedInstrument: context.normalizedInstrument,
      timeframe: context.timeframe
    })
  );
}

/** @param {unknown[]} row @param {{ normalizedInstrument: string, timeframe: string, isComplete: boolean }} context @returns {Candle} */
export function parseBinanceKline(row, context) {
  if (row.length < 7) throw new Error('Invalid Binance kline row.');
  return assertCandle({
    exchange: 'binance',
    market: 'usdt_perpetual',
    normalizedInstrument: context.normalizedInstrument,
    timeframe: context.timeframe,
    dataSourceId: DATA_SOURCES.binance,
    openTimeUtcMs: Number(row[0]),
    closeTimeUtcMs: Number(row[6]),
    open: String(row[1]),
    high: String(row[2]),
    low: String(row[3]),
    close: String(row[4]),
    volume: String(row[5]),
    isComplete: context.isComplete
  });
}

/** @param {string[]} row @param {{ normalizedInstrument: string, timeframe: string }} context @returns {Candle} */
export function parseOkxCandle(row, context) {
  if (row.length < 9) throw new Error('Invalid OKX candle row.');
  const openTimeUtcMs = Number(row[0]);
  const capability = getTimeframeCapability('okx', context.timeframe);
  if (!capability.durationMs)
    throw new Error(`Unsupported fixed duration for ${context.timeframe}.`);

  return assertCandle({
    exchange: 'okx',
    market: 'usdt_swap',
    normalizedInstrument: context.normalizedInstrument,
    timeframe: context.timeframe,
    dataSourceId: DATA_SOURCES.okx,
    openTimeUtcMs,
    closeTimeUtcMs: openTimeUtcMs + capability.durationMs - 1,
    open: row[1],
    high: row[2],
    low: row[3],
    close: row[4],
    volume: row[5],
    isComplete: row[8] === '1'
  });
}

/** @param {Exchange} exchange @param {{ status?: number, code?: string, msg?: string, headers?: Record<string, string> }} source */
export function normalizeProviderError(exchange, source) {
  const retryAfterMs = source.headers?.['retry-after']
    ? Number(source.headers['retry-after']) * 1000
    : undefined;
  return {
    exchange,
    providerCode: source.code ?? null,
    message: source.msg ?? 'Provider request failed.',
    retryable: source.status === 429 || (source.status !== undefined && source.status >= 500),
    rateLimited: source.status === 429,
    retryAfterMs: Number.isFinite(retryAfterMs) ? retryAfterMs : null
  };
}
