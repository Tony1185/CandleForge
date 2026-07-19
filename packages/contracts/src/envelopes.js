import { z } from 'zod';
import {
  JsonValueV1Schema,
  NonEmptyStringV1Schema,
  ResourceIdV1Schema,
  SchemaVersionV1Schema,
  UtcMsV1Schema
} from './primitives.js';

const ApiErrorV1Schema = z
  .object({
    code: NonEmptyStringV1Schema,
    message: NonEmptyStringV1Schema,
    details: JsonValueV1Schema.optional()
  })
  .strict();

export function createApiSuccessEnvelopeV1Schema(dataSchema = JsonValueV1Schema) {
  return z
    .object({
      version: SchemaVersionV1Schema,
      ok: z.literal(true),
      requestId: ResourceIdV1Schema,
      data: dataSchema
    })
    .strict();
}

export function createApiErrorEnvelopeV1Schema() {
  return z
    .object({
      version: SchemaVersionV1Schema,
      ok: z.literal(false),
      requestId: ResourceIdV1Schema,
      error: ApiErrorV1Schema
    })
    .strict();
}

export const ApiEnvelopeV1Schema = z.union([
  createApiSuccessEnvelopeV1Schema(),
  createApiErrorEnvelopeV1Schema()
]);

export function createWebSocketEnvelopeV1Schema(payloadSchema = JsonValueV1Schema) {
  return z
    .object({
      version: SchemaVersionV1Schema,
      type: NonEmptyStringV1Schema,
      requestId: ResourceIdV1Schema.optional(),
      sequence: z.number().int().min(1).max(Number.MAX_SAFE_INTEGER),
      emittedAtUtcMs: UtcMsV1Schema,
      payload: payloadSchema
    })
    .strict();
}

export const WebSocketEnvelopeV1Schema = createWebSocketEnvelopeV1Schema();
