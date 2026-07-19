import { SeriesIdentityV1Schema } from '@candleforge/contracts/identity.js';
import { currentCandleToCandleV1 } from '@candleforge/contracts/compat/market-data.js';

export { EXCHANGES, MARKETS } from '@candleforge/contracts/identity.js';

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
export function createSeriesKey(identity) {
  const parsed = SeriesIdentityV1Schema.safeParse({
    schemaVersion: 1,
    exchange: identity?.exchange,
    market: identity?.market,
    normalizedInstrument: identity?.normalizedInstrument,
    timeframe: identity?.timeframe,
    dataSourceId: identity?.dataSourceId
  });
  if (!parsed.success) {
    throw new Error(
      `Invalid series identity: ${parsed.error.issues[0]?.message ?? 'unknown error'}`
    );
  }

  const { exchange, market, normalizedInstrument, timeframe, dataSourceId } = parsed.data;
  return `${exchange}:${market}:${normalizedInstrument}:${timeframe}:${dataSourceId}`;
}

/** @param {Candle} candidate @returns {Candle} */
export function assertCandle(candidate) {
  currentCandleToCandleV1(candidate);

  return candidate;
}

/** @param {SeriesIdentity} left @param {SeriesIdentity} right @returns {boolean} */
export function isSameSeries(left, right) {
  return createSeriesKey(left) === createSeriesKey(right);
}
