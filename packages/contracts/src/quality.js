import { z } from 'zod';
import { TimeframeIdV1Schema } from './timeframes.js';
import { SchemaVersionV1Schema, UtcMsV1Schema } from './primitives.js';

export const CandleQualityIssueTypeV1Schema = z.enum([
  'duplicate',
  'duplicate_conflict',
  'gap',
  'invalid_ohlcv',
  'out_of_order',
  'provider_disagreement',
  'timestamp_misaligned'
]);

export const CandleQualityIssueV1Schema = z
  .object({
    schemaVersion: SchemaVersionV1Schema,
    type: CandleQualityIssueTypeV1Schema,
    openTimeUtcMs: UtcMsV1Schema.optional(),
    fromUtcMs: UtcMsV1Schema.optional(),
    toUtcMs: UtcMsV1Schema.optional(),
    reason: z.string().min(1).max(128).optional(),
    timeframe: TimeframeIdV1Schema.optional()
  })
  .strict()
  .superRefine((issue, context) => {
    if (issue.type === 'gap') {
      if (
        issue.fromUtcMs === undefined ||
        issue.toUtcMs === undefined ||
        issue.toUtcMs <= issue.fromUtcMs
      ) {
        context.addIssue({
          code: 'custom',
          message: 'A gap requires an increasing UTC range.'
        });
      }
      return;
    }

    if (issue.openTimeUtcMs === undefined) {
      context.addIssue({
        code: 'custom',
        path: ['openTimeUtcMs'],
        message: 'This quality issue requires a candle open time.'
      });
    }
    if (issue.type === 'timestamp_misaligned' && issue.timeframe === undefined) {
      context.addIssue({
        code: 'custom',
        path: ['timeframe'],
        message: 'A timestamp-alignment issue requires a timeframe.'
      });
    }
    if (issue.type === 'invalid_ohlcv' && issue.reason === undefined) {
      context.addIssue({
        code: 'custom',
        path: ['reason'],
        message: 'An invalid OHLCV issue requires a reason.'
      });
    }
  });
