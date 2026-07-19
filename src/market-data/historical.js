import { assertCandle, createSeriesKey, isSameSeries } from './contracts.js';
import { normalizeCandleBatch } from './quality.js';

/** @typedef {import('./contracts.js').Candle} Candle */
/** @typedef {import('./contracts.js').SeriesIdentity} SeriesIdentity */
/** @typedef {'binance' | 'okx'} Exchange */

/** @param {SeriesIdentity} identity @param {number} revision */
export function createHistoricalRequest(identity, revision) {
  if (!Number.isSafeInteger(revision) || revision < 1) {
    throw new Error('Historical request revision must be a positive safe integer.');
  }
  return { seriesKey: createSeriesKey(identity), revision };
}

/**
 * A response can update state only when it belongs to the active source selection.
 * @param {{ seriesKey: string, revision: number }} active
 * @param {{ seriesKey: string, revision: number }} response
 */
export function isCurrentHistoricalResponse(active, response) {
  return active.seriesKey === response.seriesKey && active.revision === response.revision;
}

/**
 * Calculates an explicit provider cursor from normalized, sorted candle pages.
 * The adapter owns translating this cursor into its provider request parameter.
 * @param {Exchange} exchange
 * @param {Candle[]} candles
 */
export function nextHistoricalCursor(exchange, candles) {
  if (candles.length === 0) return null;
  const normalized = normalizeCandleBatch(candles).candles;
  const last = normalized[normalized.length - 1];
  return {
    exchange,
    lastOpenTimeUtcMs: last.openTimeUtcMs,
    nextOpenTimeUtcMs: last.closeTimeUtcMs + 1
  };
}

/**
 * Creates an exclusive cursor for loading candles older than the current earliest candle.
 * The adapter translates it to Binance `endTime` or OKX `after` without mixing sources.
 * @param {Exchange} exchange
 * @param {Candle[]} candles
 */
export function previousHistoricalCursor(exchange, candles) {
  if (candles.length === 0) return null;
  const normalized = normalizeCandleBatch(candles).candles;
  const first = normalized[0];
  return {
    exchange,
    beforeOpenTimeUtcMs: first.openTimeUtcMs - 1
  };
}

/**
 * Merges REST history and a source-identical update stream without crossing source boundaries.
 * Conflicting closed candles remain visible as quality issues instead of being silently overwritten.
 * @param {Candle[]} historical
 * @param {Candle[]} updates
 */
export function reconcileCandleUpdates(historical, updates) {
  const combined = [...historical];
  const issues = [];

  for (const update of updates) {
    const next = assertCandle(update);
    const existingIndex = combined.findIndex(
      (candle) => candle.openTimeUtcMs === next.openTimeUtcMs
    );
    if (existingIndex === -1) {
      combined.push(next);
      continue;
    }

    const existing = combined[existingIndex];
    if (!isSameSeries(existing, next)) {
      throw new Error('REST and update candles must have the same source identity.');
    }
    if (existing.isComplete && next.isComplete && !sameOhlcv(existing, next)) {
      issues.push({ type: 'provider_disagreement', openTimeUtcMs: next.openTimeUtcMs });
      continue;
    }
    combined[existingIndex] = next;
  }

  const normalized = normalizeCandleBatch(combined);
  return { candles: normalized.candles, issues: [...issues, ...normalized.issues] };
}

/** @param {Candle} left @param {Candle} right */
function sameOhlcv(left, right) {
  return (
    left.open === right.open &&
    left.high === right.high &&
    left.low === right.low &&
    left.close === right.close &&
    left.volume === right.volume
  );
}
