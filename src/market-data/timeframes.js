const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** @typedef {'binance' | 'okx'} Exchange */
/** @typedef {{ nativeValue: string | null, classification: 'native' | 'locally_aggregated' | 'unsupported', durationMs?: number | null, aggregationSource?: string }} TimeframeCapability */

export const TIMEFRAME_CAPABILITIES = Object.freeze({
  binance: Object.freeze({
    '1m': { nativeValue: '1m', classification: 'native', durationMs: 60_000 },
    '3m': { nativeValue: '3m', classification: 'native', durationMs: 180_000 },
    '5m': { nativeValue: '5m', classification: 'native', durationMs: 300_000 },
    '15m': { nativeValue: '15m', classification: 'native', durationMs: 900_000 },
    '30m': { nativeValue: '30m', classification: 'native', durationMs: 1_800_000 },
    '1h': { nativeValue: '1h', classification: 'native', durationMs: HOUR },
    '2h': { nativeValue: '2h', classification: 'native', durationMs: 2 * HOUR },
    '4h': { nativeValue: '4h', classification: 'native', durationMs: 4 * HOUR },
    '6h': { nativeValue: '6h', classification: 'native', durationMs: 6 * HOUR },
    '8h': { nativeValue: '8h', classification: 'native', durationMs: 8 * HOUR },
    '12h': { nativeValue: '12h', classification: 'native', durationMs: 12 * HOUR },
    '1d': { nativeValue: '1d', classification: 'native', durationMs: DAY },
    '3d': { nativeValue: '3d', classification: 'native', durationMs: 3 * DAY },
    '1w': { nativeValue: '1w', classification: 'native', durationMs: 7 * DAY },
    '1M': { nativeValue: '1M', classification: 'native', durationMs: null }
  }),
  okx: Object.freeze({
    '1m': { nativeValue: '1m', classification: 'native', durationMs: 60_000 },
    '3m': { nativeValue: '3m', classification: 'native', durationMs: 180_000 },
    '5m': { nativeValue: '5m', classification: 'native', durationMs: 300_000 },
    '15m': { nativeValue: '15m', classification: 'native', durationMs: 900_000 },
    '30m': { nativeValue: '30m', classification: 'native', durationMs: 1_800_000 },
    '1h': { nativeValue: '1H', classification: 'native', durationMs: HOUR },
    '2h': { nativeValue: '2H', classification: 'native', durationMs: 2 * HOUR },
    '4h': { nativeValue: '4H', classification: 'native', durationMs: 4 * HOUR },
    '6h': { nativeValue: '6H', classification: 'native', durationMs: 6 * HOUR },
    '8h': {
      nativeValue: null,
      classification: 'locally_aggregated',
      aggregationSource: '1h',
      durationMs: 8 * HOUR
    },
    '12h': { nativeValue: '12H', classification: 'native', durationMs: 12 * HOUR },
    '1d': { nativeValue: '1D', classification: 'native', durationMs: DAY },
    '3d': { nativeValue: '3D', classification: 'native', durationMs: 3 * DAY },
    '1w': { nativeValue: '1W', classification: 'native', durationMs: 7 * DAY },
    '1M': { nativeValue: '1M', classification: 'native', durationMs: null }
  })
});

/** @param {Exchange} exchange @param {string} timeframe @returns {TimeframeCapability} */
export function getTimeframeCapability(exchange, timeframe) {
  const capabilities = /** @type {Record<string, TimeframeCapability> | undefined} */ (
    TIMEFRAME_CAPABILITIES[exchange]
  );
  const capability = capabilities?.[timeframe];
  if (!capability) {
    return Object.freeze({ classification: 'unsupported', nativeValue: null });
  }
  return capability;
}

/** @param {Exchange} exchange @param {string} timeframe */
export function describeTimeframeProvenance(exchange, timeframe) {
  const capability = getTimeframeCapability(exchange, timeframe);
  if (capability.classification === 'native') return `Native ${timeframe} public candles`;
  if (capability.classification === 'locally_aggregated' && capability.aggregationSource) {
    return `Locally aggregated ${timeframe} from complete ${capability.aggregationSource} public candles`;
  }
  return `Unsupported ${timeframe}`;
}

/** @param {number} openTimeUtcMs @param {string} timeframe @returns {number} */
export function utcBucketStart(openTimeUtcMs, timeframe) {
  const capability = getTimeframeCapability('okx', timeframe);
  if (!capability.durationMs) {
    const date = new Date(openTimeUtcMs);
    return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1);
  }
  return Math.floor(openTimeUtcMs / capability.durationMs) * capability.durationMs;
}
