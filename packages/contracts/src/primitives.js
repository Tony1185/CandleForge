import { z } from 'zod';

export const SchemaVersionV1Schema = z.literal(1);
export const SchemaVersionV2Schema = z.literal(2);

export const UtcMsV1Schema = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
export const UtcMsV2Schema = UtcMsV1Schema;

export const RevisionV1Schema = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
export const RevisionV2Schema = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER);

export const ResourceIdV1Schema = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9:_-]{0,127}$/);

export const NonEmptyStringV1Schema = z.string().min(1).max(512).regex(/\S/);

/** @type {import('zod').ZodType<unknown>} */
export const JsonValueV1Schema = z.lazy(() =>
  z.union([
    z.string(),
    z.number().finite(),
    z.boolean(),
    z.null(),
    z.array(JsonValueV1Schema),
    z.record(z.string(), JsonValueV1Schema)
  ])
);
