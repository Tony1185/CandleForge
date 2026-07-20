import { CandleV1Schema, CandleV2Schema } from '../candles.js';
import { createStableInstrumentId, parseStableInstrumentId } from '../identity.js';
import { CandleQualityIssueV1Schema } from '../quality.js';

export const CURRENT_DATA_SOURCE_VERSIONS = Object.freeze({
  'binance-public-usdm': '1.0.0',
  'okx-public-swap': '1.0.0'
});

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

/** @param {unknown} candidate @param {{ receivedAtUtcMs: number, revision?: number, providerEventTimeUtcMs?: number }} [metadata] */
export function candleV1ToCandleV2(candidate, metadata) {
  const candle = CandleV1Schema.parse(candidate);
  if (!metadata || typeof metadata !== 'object' || Array.isArray(metadata)) {
    throw new TypeError('CandleV2 migration metadata is required.');
  }

  const source = sourceIdentityV2FromCandleV1(candle);
  return CandleV2Schema.parse({
    schemaVersion: 2,
    series: source.series,
    openTimeUtcMs: candle.openTimeUtcMs,
    closeTimeUtcMs: candle.closeTimeUtcMs,
    open: candle.open,
    high: candle.high,
    low: candle.low,
    close: candle.close,
    ...(candle.series.exchange === 'binance'
      ? { baseVolume: candle.volume }
      : { contractVolume: candle.volume }),
    isFinal: candle.isComplete,
    revision: metadata.revision ?? 1,
    providerEventTimeUtcMs: metadata.providerEventTimeUtcMs,
    receivedAtUtcMs: metadata.receivedAtUtcMs
  });
}

/** @param {unknown} candidate */
export function candleV2ToCandleV1(candidate) {
  const candle = CandleV2Schema.parse(candidate);
  const instrument = parseStableInstrumentId(candle.series.instrumentId);
  const volume = candle.series.exchange === 'binance' ? candle.baseVolume : candle.contractVolume;
  if (!volume) {
    throw new TypeError('CandleV2 has no unambiguous legacy volume projection.');
  }

  return CandleV1Schema.parse({
    schemaVersion: 1,
    series: {
      schemaVersion: 1,
      exchange: candle.series.exchange,
      market: candle.series.market,
      normalizedInstrument: normalizedInstrumentFromNative(instrument),
      timeframe: candle.series.timeframe,
      dataSourceId: candle.series.dataSourceId
    },
    openTimeUtcMs: candle.openTimeUtcMs,
    closeTimeUtcMs: candle.closeTimeUtcMs,
    open: candle.open,
    high: candle.high,
    low: candle.low,
    close: candle.close,
    volume,
    isComplete: candle.isFinal
  });
}

/** @param {unknown} candidate @param {{ receivedAtUtcMs: number, revision?: number, providerEventTimeUtcMs?: number }} [metadata] */
export function currentCandleToCandleV2(candidate, metadata) {
  return candleV1ToCandleV2(currentCandleToCandleV1(candidate), metadata);
}

/** @param {unknown} candidate */
export function candleV2ToCurrentCandle(candidate) {
  return candleV1ToCurrentCandle(candleV2ToCandleV1(candidate));
}

/** @param {unknown} candidate */
export function currentIssuesToQualityV1(candidate) {
  if (!Array.isArray(candidate)) throw new TypeError('Current quality issues must be an array.');

  return candidate.map((issue) => CandleQualityIssueV1Schema.parse({ ...issue, schemaVersion: 1 }));
}

/** @param {{ series: { exchange: string, market: string, normalizedInstrument: string, dataSourceId: string, timeframe: string } }} candle */
function sourceIdentityV2FromCandleV1(candle) {
  const aggregate = /^(binance-public-usdm|okx-public-swap):aggregate:([A-Za-z0-9]+)$/.exec(
    candle.series.dataSourceId
  );
  const dataSourceId = aggregate ? aggregate[1] : candle.series.dataSourceId;
  const dataSourceVersion =
    CURRENT_DATA_SOURCE_VERSIONS[
      /** @type {keyof typeof CURRENT_DATA_SOURCE_VERSIONS} */ (dataSourceId)
    ];
  if (!dataSourceVersion) {
    throw new TypeError(
      `No CandleV2 source-version migration exists for ${candle.series.dataSourceId}.`
    );
  }

  const exchange = /** @type {'binance' | 'okx'} */ (candle.series.exchange);
  const market = /** @type {'usdt_perpetual' | 'usdt_swap'} */ (candle.series.market);
  const nativeInstrumentId = nativeInstrumentFromNormalized({
    exchange,
    market,
    normalizedInstrument: candle.series.normalizedInstrument
  });
  return {
    series: {
      schemaVersion: 2,
      exchange,
      market,
      instrumentId: createStableInstrumentId(exchange, market, nativeInstrumentId),
      timeframe: candle.series.timeframe,
      dataSourceId: candle.series.dataSourceId,
      dataSourceVersion,
      ...(aggregate
        ? {
            derivation: {
              kind: 'aggregate',
              sourceTimeframe: aggregate[2],
              boundaryPolicyVersion: '1.0.0'
            }
          }
        : {})
    }
  };
}

/** @param {{ exchange: 'binance' | 'okx', market: 'usdt_perpetual' | 'usdt_swap', normalizedInstrument: string }} series */
function nativeInstrumentFromNormalized(series) {
  const match = /^([A-Z0-9]+)-USDT-PERP$/.exec(series.normalizedInstrument);
  if (!match) {
    throw new TypeError(
      `Unsupported legacy normalized instrument: ${series.normalizedInstrument}.`
    );
  }

  return series.exchange === 'binance' ? `${match[1]}USDT` : `${match[1]}-USDT-SWAP`;
}

/** @param {{ exchange: 'binance' | 'okx', market: 'usdt_perpetual' | 'usdt_swap', nativeInstrumentId: string }} instrument */
function normalizedInstrumentFromNative(instrument) {
  if (instrument.exchange === 'binance' && instrument.market === 'usdt_perpetual') {
    if (!instrument.nativeInstrumentId.endsWith('USDT')) {
      throw new TypeError('Unsupported Binance stable instrument identity.');
    }
    return `${instrument.nativeInstrumentId.slice(0, -4)}-USDT-PERP`;
  }
  if (instrument.exchange === 'okx' && instrument.market === 'usdt_swap') {
    const match = /^([A-Z0-9]+)-USDT-SWAP$/.exec(instrument.nativeInstrumentId);
    if (match) return `${match[1]}-USDT-PERP`;
  }

  throw new TypeError('Unsupported stable instrument identity.');
}
