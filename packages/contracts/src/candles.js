import { z } from 'zod';
import { DecimalStringV1Schema } from './decimal.js';
import { SeriesIdentityV1Schema, SeriesIdentityV2Schema } from './identity.js';
import {
  RevisionV2Schema,
  SchemaVersionV1Schema,
  SchemaVersionV2Schema,
  UtcMsV1Schema,
  UtcMsV2Schema
} from './primitives.js';

export const CandleV1Schema = z
  .object({
    schemaVersion: SchemaVersionV1Schema,
    series: SeriesIdentityV1Schema,
    openTimeUtcMs: UtcMsV1Schema,
    closeTimeUtcMs: UtcMsV1Schema,
    open: DecimalStringV1Schema,
    high: DecimalStringV1Schema,
    low: DecimalStringV1Schema,
    close: DecimalStringV1Schema,
    volume: DecimalStringV1Schema,
    isComplete: z.boolean()
  })
  .strict()
  .superRefine((candle, context) => {
    if (candle.closeTimeUtcMs <= candle.openTimeUtcMs) {
      context.addIssue({
        code: 'custom',
        path: ['closeTimeUtcMs'],
        message: 'Candle close time must be after open time.'
      });
    }
  });

export const CandleV2Schema = z
  .object({
    schemaVersion: SchemaVersionV2Schema,
    series: SeriesIdentityV2Schema,
    openTimeUtcMs: UtcMsV2Schema,
    closeTimeUtcMs: UtcMsV2Schema,
    open: DecimalStringV1Schema,
    high: DecimalStringV1Schema,
    low: DecimalStringV1Schema,
    close: DecimalStringV1Schema,
    baseVolume: DecimalStringV1Schema.optional(),
    quoteVolume: DecimalStringV1Schema.optional(),
    contractVolume: DecimalStringV1Schema.optional(),
    takerBuyBaseVolume: DecimalStringV1Schema.optional(),
    takerBuyQuoteVolume: DecimalStringV1Schema.optional(),
    tradeCount: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER).optional(),
    isFinal: z.boolean(),
    revision: RevisionV2Schema,
    providerEventTimeUtcMs: UtcMsV2Schema.optional(),
    receivedAtUtcMs: UtcMsV2Schema
  })
  .strict()
  .superRefine((candle, context) => {
    if (candle.closeTimeUtcMs <= candle.openTimeUtcMs) {
      context.addIssue({
        code: 'custom',
        path: ['closeTimeUtcMs'],
        message: 'Candle close time must be after open time.'
      });
    }
  });
