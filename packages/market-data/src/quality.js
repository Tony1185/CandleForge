import { assertCandle, createSeriesKey, isSameSeries } from './contracts.js';
import { utcBucketStart } from './timeframes.js';

/** @typedef {import('./contracts.js').Candle} Candle */
/** @typedef {{ type: string, openTimeUtcMs?: number, fromUtcMs?: number, toUtcMs?: number, reason?: string, timeframe?: string }} CandleQualityIssue */

/** @param {Candle[]} candles */
export function normalizeCandleBatch(candles) {
  /** @type {Map<string, Candle>} */
  const byOpenTime = new Map();
  /** @type {CandleQualityIssue[]} */
  const issues = [];
  let previousArrival = null;

  for (const rawCandle of candles) {
    const candle = assertCandle(rawCandle);
    issues.push(...validateCandleQuality(candle));
    if (previousArrival && candle.openTimeUtcMs < previousArrival.openTimeUtcMs) {
      issues.push({ type: 'out_of_order', openTimeUtcMs: candle.openTimeUtcMs });
    }
    previousArrival = candle;
    const key = `${createSeriesKey(candle)}:${candle.openTimeUtcMs}`;
    const existing = byOpenTime.get(key);

    if (existing) {
      if (JSON.stringify(existing) !== JSON.stringify(candle)) {
        issues.push({ type: 'duplicate_conflict', openTimeUtcMs: candle.openTimeUtcMs });
      } else {
        issues.push({ type: 'duplicate', openTimeUtcMs: candle.openTimeUtcMs });
      }
      continue;
    }
    byOpenTime.set(key, candle);
  }

  const normalized = [...byOpenTime.values()].sort(
    (left, right) => left.openTimeUtcMs - right.openTimeUtcMs
  );
  for (let index = 1; index < normalized.length; index += 1) {
    const previous = normalized[index - 1];
    const current = normalized[index];
    if (!isSameSeries(previous, current)) {
      throw new Error('A candle batch must contain exactly one source series.');
    }
    if (current.openTimeUtcMs !== previous.closeTimeUtcMs + 1) {
      issues.push({
        type: 'gap',
        fromUtcMs: previous.closeTimeUtcMs + 1,
        toUtcMs: current.openTimeUtcMs
      });
    }
  }

  return { candles: normalized, issues };
}

/** @param {Candle} candle @returns {CandleQualityIssue[]} */
function validateCandleQuality(candle) {
  /** @type {CandleQualityIssue[]} */
  const issues = [];
  const open = parseDecimal(candle.open);
  const high = parseDecimal(candle.high);
  const low = parseDecimal(candle.low);
  const close = parseDecimal(candle.close);
  const volume = parseDecimal(candle.volume);

  if (!open || !high || !low || !close || !volume) {
    issues.push({
      type: 'invalid_ohlcv',
      openTimeUtcMs: candle.openTimeUtcMs,
      reason: 'non_decimal_value'
    });
  } else if (
    compareDecimals(high, low) < 0 ||
    compareDecimals(open, low) < 0 ||
    compareDecimals(open, high) > 0 ||
    compareDecimals(close, low) < 0 ||
    compareDecimals(close, high) > 0 ||
    compareDecimals(volume, { coefficient: 0n, scale: 0 }) < 0
  ) {
    issues.push({
      type: 'invalid_ohlcv',
      openTimeUtcMs: candle.openTimeUtcMs,
      reason: 'range_violation'
    });
  }

  if (utcBucketStart(candle.openTimeUtcMs, candle.timeframe) !== candle.openTimeUtcMs) {
    issues.push({
      type: 'timestamp_misaligned',
      openTimeUtcMs: candle.openTimeUtcMs,
      timeframe: candle.timeframe
    });
  }

  return issues;
}

/** @typedef {{ coefficient: bigint, scale: number }} Decimal */

/** @param {unknown} value @returns {Decimal | null} */
function parseDecimal(value) {
  if (typeof value !== 'string') return null;
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(value);
  if (!match) return null;
  const coefficient = BigInt(`${match[1]}${match[2]}${match[3] ?? ''}`);
  return { coefficient, scale: match[3]?.length ?? 0 };
}

/** @param {Decimal} left @param {Decimal} right */
function compareDecimals(left, right) {
  const scale = Math.max(left.scale, right.scale);
  const leftValue = left.coefficient * 10n ** BigInt(scale - left.scale);
  const rightValue = right.coefficient * 10n ** BigInt(scale - right.scale);
  return leftValue === rightValue ? 0 : leftValue > rightValue ? 1 : -1;
}

/** @param {Candle} candle @returns {boolean} */
export function canUseForHistoricalBacktest(candle) {
  return assertCandle(candle).isComplete;
}
