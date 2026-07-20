import { z } from 'zod';
import { SchemaVersionV1Schema, SchemaVersionV2Schema } from './primitives.js';
import { TimeframeIdV1Schema } from './timeframes.js';

export const EXCHANGES = Object.freeze(['binance', 'okx']);
export const MARKETS = Object.freeze(['usdt_perpetual', 'usdt_swap']);

export const ExchangeV1Schema = z.enum(EXCHANGES);
export const MarketV1Schema = z.enum(MARKETS);

export const DataSourceVersionV2Schema = z
  .string()
  .regex(/^(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)(?:-[0-9A-Za-z.-]+)?$/);
export const NativeInstrumentIdV2Schema = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[A-Za-z0-9][A-Za-z0-9_-]*$/);

export const SeriesIdentityV1Schema = z
  .object({
    schemaVersion: SchemaVersionV1Schema,
    exchange: ExchangeV1Schema,
    market: MarketV1Schema,
    normalizedInstrument: z.string().min(1).max(128).regex(/\S/),
    timeframe: TimeframeIdV1Schema,
    dataSourceId: z.string().min(1).max(160).regex(/\S/)
  })
  .strict()
  .superRefine((identity, context) => {
    const expectedMarket = identity.exchange === 'binance' ? 'usdt_perpetual' : 'usdt_swap';
    if (identity.market !== expectedMarket) {
      context.addIssue({
        code: 'custom',
        path: ['market'],
        message: `${identity.exchange} requires ${expectedMarket}.`
      });
    }
  });

export const SeriesDerivationV2Schema = z
  .object({
    kind: z.enum(['native', 'aggregate']),
    sourceTimeframe: TimeframeIdV1Schema.optional(),
    boundaryPolicyVersion: DataSourceVersionV2Schema.optional()
  })
  .strict()
  .superRefine((derivation, context) => {
    if (derivation.kind === 'aggregate' && !derivation.sourceTimeframe) {
      context.addIssue({
        code: 'custom',
        path: ['sourceTimeframe'],
        message: 'An aggregate derivation requires its source timeframe.'
      });
    }
  });

export const SeriesIdentityV2Schema = z
  .object({
    schemaVersion: SchemaVersionV2Schema,
    exchange: ExchangeV1Schema,
    market: MarketV1Schema,
    instrumentId: z.string().min(1).max(320),
    timeframe: TimeframeIdV1Schema,
    dataSourceId: z.string().min(1).max(160).regex(/\S/),
    dataSourceVersion: DataSourceVersionV2Schema,
    derivation: SeriesDerivationV2Schema.optional()
  })
  .strict()
  .superRefine((identity, context) => {
    const expectedMarket = identity.exchange === 'binance' ? 'usdt_perpetual' : 'usdt_swap';
    if (identity.market !== expectedMarket) {
      context.addIssue({
        code: 'custom',
        path: ['market'],
        message: `${identity.exchange} requires ${expectedMarket}.`
      });
    }

    try {
      const instrument = parseStableInstrumentId(identity.instrumentId);
      if (instrument.exchange !== identity.exchange || instrument.market !== identity.market) {
        context.addIssue({
          code: 'custom',
          path: ['instrumentId'],
          message: 'Stable instrument identity must match exchange and market.'
        });
      }
    } catch {
      context.addIssue({
        code: 'custom',
        path: ['instrumentId'],
        message: 'Invalid stable instrument identity.'
      });
    }
  });

/** @param {'binance' | 'okx'} exchange @param {'usdt_perpetual' | 'usdt_swap'} market @param {string} nativeInstrumentId */
export function createStableInstrumentId(exchange, market, nativeInstrumentId) {
  const parsedExchange = ExchangeV1Schema.parse(exchange);
  const parsedMarket = MarketV1Schema.parse(market);
  const parsedNativeId = NativeInstrumentIdV2Schema.parse(nativeInstrumentId);
  return `${parsedExchange}:${parsedMarket}:${parsedNativeId}`;
}

/** @param {string} instrumentId */
export function parseStableInstrumentId(instrumentId) {
  const match = /^(binance|okx):(usdt_perpetual|usdt_swap):([A-Za-z0-9][A-Za-z0-9_-]*)$/.exec(
    instrumentId
  );
  if (!match) throw new TypeError('Invalid stable instrument identity.');

  return {
    exchange: /** @type {'binance' | 'okx'} */ (match[1]),
    market: /** @type {'usdt_perpetual' | 'usdt_swap'} */ (match[2]),
    nativeInstrumentId: match[3]
  };
}

/** @param {unknown} identity */
export function createSeriesIdentityV2Key(identity) {
  const parsed = SeriesIdentityV2Schema.parse(identity);
  return JSON.stringify([
    parsed.exchange,
    parsed.market,
    parsed.instrumentId,
    parsed.timeframe,
    parsed.dataSourceId,
    parsed.dataSourceVersion,
    parsed.derivation ?? null
  ]);
}
