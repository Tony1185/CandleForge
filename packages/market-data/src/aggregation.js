import { assertCandle, createSeriesKey, isSameSeries } from './contracts.js';
import { getTimeframeCapability, utcBucketStart } from './timeframes.js';

/** @typedef {import('./contracts.js').Candle} Candle */

/**
 * Aggregates complete candles from one explicit source series. Input is never mixed
 * across exchanges, markets, instruments, timeframes, or data-source identities.
 * @param {Candle[]} candles
 * @param {string} targetTimeframe
 * @returns {Candle[]}
 */
export function aggregateCandles(candles, targetTimeframe) {
  if (candles.length === 0) return [];
  const source = candles
    .map(assertCandle)
    .sort((left, right) => left.openTimeUtcMs - right.openTimeUtcMs);
  const identity = source[0];
  const capability = getTimeframeCapability(identity.exchange, targetTimeframe);

  if (capability.classification !== 'locally_aggregated' || !capability.aggregationSource) {
    throw new Error(`${targetTimeframe} is not locally aggregated for ${identity.exchange}.`);
  }
  const aggregationSource = capability.aggregationSource;
  if (identity.timeframe !== aggregationSource) {
    throw new Error(`Aggregation requires ${aggregationSource} source candles.`);
  }

  for (const candle of source) {
    if (!isSameSeries(identity, candle)) {
      throw new Error('Aggregation cannot mix source series.');
    }
    if (!candle.isComplete) {
      throw new Error('Aggregation cannot use incomplete candles.');
    }
  }

  /** @type {Map<number, Candle[]>} */
  const buckets = new Map();
  for (const candle of source) {
    const bucketStart = utcAggregationBucketStart(candle.openTimeUtcMs, targetTimeframe);
    const bucket = buckets.get(bucketStart) ?? [];
    bucket.push(candle);
    buckets.set(bucketStart, bucket);
  }

  return [...buckets.entries()].flatMap(([bucketStart, bucket]) => {
    const expectedCount = expectedSourceCandleCount(
      bucketStart,
      targetTimeframe,
      aggregationSource
    );
    if (bucket.length !== expectedCount || !isContiguous(bucket)) return [];

    return [
      assertCandle({
        exchange: identity.exchange,
        market: identity.market,
        normalizedInstrument: identity.normalizedInstrument,
        timeframe: targetTimeframe,
        dataSourceId: `${identity.dataSourceId}:aggregate:${aggregationSource}`,
        openTimeUtcMs: bucketStart,
        closeTimeUtcMs: bucket[bucket.length - 1].closeTimeUtcMs,
        open: bucket[0].open,
        high: maximum(bucket.map((candle) => candle.high)),
        low: minimum(bucket.map((candle) => candle.low)),
        close: bucket[bucket.length - 1].close,
        volume: sum(bucket.map((candle) => candle.volume)),
        isComplete: true
      })
    ];
  });
}

/** @param {number} openTimeUtcMs @param {string} timeframe */
export function utcAggregationBucketStart(openTimeUtcMs, timeframe) {
  if (timeframe === '1w') {
    const date = new Date(openTimeUtcMs);
    const midnight = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
    const mondayOffset = (date.getUTCDay() + 6) % 7;
    return midnight - mondayOffset * 24 * 60 * 60 * 1000;
  }
  return utcBucketStart(openTimeUtcMs, timeframe);
}

/** @param {number} bucketStart @param {string} targetTimeframe @param {string} sourceTimeframe */
function expectedSourceCandleCount(bucketStart, targetTimeframe, sourceTimeframe) {
  if (sourceTimeframe !== '1h') {
    throw new Error(`Unsupported aggregation source timeframe: ${sourceTimeframe}.`);
  }
  const durationMs = getTimeframeCapability('okx', targetTimeframe).durationMs;
  if (!durationMs) throw new Error(`Unsupported fixed duration for ${targetTimeframe}.`);
  return durationMs / 3_600_000;
}

/** @param {Candle[]} candles */
function isContiguous(candles) {
  return candles.every(
    (candle, index) => index === 0 || candle.openTimeUtcMs === candles[index - 1].closeTimeUtcMs + 1
  );
}

/** @param {string[]} values */
function sum(values) {
  return values.reduce((total, value) => total + Number(value), 0).toString();
}

/** @param {string[]} values */
function maximum(values) {
  return Math.max(...values.map(Number)).toString();
}

/** @param {string[]} values */
function minimum(values) {
  return Math.min(...values.map(Number)).toString();
}

/** @param {Candle} candle */
export function aggregationSeriesKey(candle) {
  return createSeriesKey(candle);
}
