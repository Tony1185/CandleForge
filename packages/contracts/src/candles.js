import { z } from 'zod';
import { DecimalStringV1Schema } from './decimal.js';
import { SeriesIdentityV1Schema } from './identity.js';
import { SchemaVersionV1Schema, UtcMsV1Schema } from './primitives.js';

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
