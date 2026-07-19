import { CandleV1Schema } from '../candles.js';
import { CandleQualityIssueV1Schema } from '../quality.js';

/** @param {unknown} candidate */
export function currentCandleToCandleV1(candidate) {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
    throw new TypeError('A current candle must be an object.');
  }

  const candle = /** @type {Record<string, unknown>} */ (candidate);
  return CandleV1Schema.parse({
    schemaVersion: 1,
    series: {
      schemaVersion: 1,
      exchange: candle.exchange,
      market: candle.market,
      normalizedInstrument: candle.normalizedInstrument,
      timeframe: candle.timeframe,
      dataSourceId: candle.dataSourceId
    },
    openTimeUtcMs: candle.openTimeUtcMs,
    closeTimeUtcMs: candle.closeTimeUtcMs,
    open: candle.open,
    high: candle.high,
    low: candle.low,
    close: candle.close,
    volume: candle.volume,
    isComplete: candle.isComplete
  });
}

/** @param {unknown} candidate */
export function candleV1ToCurrentCandle(candidate) {
  const candle = CandleV1Schema.parse(candidate);
  return {
    exchange: candle.series.exchange,
    market: candle.series.market,
    normalizedInstrument: candle.series.normalizedInstrument,
    timeframe: candle.series.timeframe,
    dataSourceId: candle.series.dataSourceId,
    openTimeUtcMs: candle.openTimeUtcMs,
    closeTimeUtcMs: candle.closeTimeUtcMs,
    open: candle.open,
    high: candle.high,
    low: candle.low,
    close: candle.close,
    volume: candle.volume,
    isComplete: candle.isComplete
  };
}

/** @param {unknown} candidate */
export function currentIssuesToQualityV1(candidate) {
  if (!Array.isArray(candidate)) throw new TypeError('Current quality issues must be an array.');

  return candidate.map((issue) => CandleQualityIssueV1Schema.parse({ ...issue, schemaVersion: 1 }));
}
