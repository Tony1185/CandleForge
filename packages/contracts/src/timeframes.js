import { z } from 'zod';
import { SchemaVersionV1Schema } from './primitives.js';

export const TimeframeIdV1Schema = z.enum([
  '1m',
  '3m',
  '5m',
  '15m',
  '30m',
  '1h',
  '2h',
  '4h',
  '6h',
  '8h',
  '12h',
  '1d',
  '3d',
  '1w',
  '1M'
]);

const FixedTimeframeIdV1Schema = z.enum([
  '1m',
  '3m',
  '5m',
  '15m',
  '30m',
  '1h',
  '2h',
  '4h',
  '6h',
  '8h',
  '12h',
  '1d',
  '3d'
]);

const FixedTimeframeDefinitionV1Schema = z
  .object({
    schemaVersion: SchemaVersionV1Schema,
    id: FixedTimeframeIdV1Schema,
    kind: z.literal('fixed'),
    durationMs: z.number().int().positive().max(Number.MAX_SAFE_INTEGER)
  })
  .strict();

const UtcWeekTimeframeDefinitionV1Schema = z
  .object({
    schemaVersion: SchemaVersionV1Schema,
    id: z.literal('1w'),
    kind: z.literal('utc_week')
  })
  .strict();

const UtcMonthTimeframeDefinitionV1Schema = z
  .object({
    schemaVersion: SchemaVersionV1Schema,
    id: z.literal('1M'),
    kind: z.literal('utc_month')
  })
  .strict();

export const TimeframeDefinitionV1Schema = z.discriminatedUnion('kind', [
  FixedTimeframeDefinitionV1Schema,
  UtcWeekTimeframeDefinitionV1Schema,
  UtcMonthTimeframeDefinitionV1Schema
]);
