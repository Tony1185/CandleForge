import { z } from 'zod';
import { SchemaVersionV1Schema } from './primitives.js';
import { TimeframeIdV1Schema } from './timeframes.js';

export const EXCHANGES = Object.freeze(['binance', 'okx']);
export const MARKETS = Object.freeze(['usdt_perpetual', 'usdt_swap']);

export const ExchangeV1Schema = z.enum(EXCHANGES);
export const MarketV1Schema = z.enum(MARKETS);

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
