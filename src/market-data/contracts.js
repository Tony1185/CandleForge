export const EXCHANGES = Object.freeze(['binance', 'okx']);
export const MARKETS = Object.freeze(['usdt_perpetual', 'usdt_swap']);

/** @typedef {'binance' | 'okx'} Exchange */
/** @typedef {'usdt_perpetual' | 'usdt_swap'} Market */
/** @typedef {{ exchange: Exchange, market: Market, normalizedInstrument: string, timeframe: string, dataSourceId: string }} SeriesIdentity */
/** @typedef {SeriesIdentity & { openTimeUtcMs: number, closeTimeUtcMs: number, open: string, high: string, low: string, close: string, volume: string, isComplete: boolean }} Candle */

/**
 * Builds the only cache identity accepted by the market-data boundary.
 * The explicit exchange and data source prevent cross-exchange series reuse.
 * @param {SeriesIdentity} identity
 * @returns {string}
 */
export function createSeriesKey({
  exchange,
  market,
  normalizedInstrument,
  timeframe,
  dataSourceId
}) {
  if (!EXCHANGES.includes(exchange)) throw new Error(`Unsupported exchange: ${exchange}`);
  if (!MARKETS.includes(market)) throw new Error(`Unsupported market: ${market}`);
  if (!normalizedInstrument || !timeframe || !dataSourceId) {
    throw new Error('Series identity requires instrument, timeframe, and data source.');
  }

  return `${exchange}:${market}:${normalizedInstrument}:${timeframe}:${dataSourceId}`;
}

/** @param {Candle} candidate @returns {Candle} */
export function assertCandle(candidate) {
  /** @type {Array<keyof Candle>} */
  const required = [
    'exchange',
    'market',
    'normalizedInstrument',
    'timeframe',
    'dataSourceId',
    'openTimeUtcMs',
    'closeTimeUtcMs',
    'open',
    'high',
    'low',
    'close',
    'volume',
    'isComplete'
  ];

  for (const field of required) {
    if (candidate[field] === undefined || candidate[field] === null) {
      throw new Error(`Candle is missing ${field}.`);
    }
  }
  createSeriesKey(candidate);
  if (!Number.isInteger(candidate.openTimeUtcMs) || !Number.isInteger(candidate.closeTimeUtcMs)) {
    throw new Error('Candle timestamps must be UTC milliseconds.');
  }
  if (candidate.closeTimeUtcMs <= candidate.openTimeUtcMs) {
    throw new Error('Candle close time must be after open time.');
  }
  if (typeof candidate.isComplete !== 'boolean') {
    throw new Error('Candle completion state must be boolean.');
  }

  return candidate;
}

/** @param {SeriesIdentity} left @param {SeriesIdentity} right @returns {boolean} */
export function isSameSeries(left, right) {
  return createSeriesKey(left) === createSeriesKey(right);
}
