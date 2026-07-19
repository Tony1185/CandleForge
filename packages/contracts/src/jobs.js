import { z } from 'zod';
import {
  NonEmptyStringV1Schema,
  ResourceIdV1Schema,
  RevisionV1Schema,
  SchemaVersionV1Schema,
  UtcMsV1Schema
} from './primitives.js';

export const JobStateV1Schema = z.enum(['queued', 'running', 'completed', 'failed', 'cancelled']);

export const JobProgressV1Schema = z
  .object({
    completed: RevisionV1Schema,
    total: RevisionV1Schema.refine((value) => value > 0, 'Progress total must be positive.')
  })
  .strict()
  .superRefine((progress, context) => {
    if (progress.completed > progress.total) {
      context.addIssue({
        code: 'custom',
        path: ['completed'],
        message: 'Progress cannot exceed total.'
      });
    }
  });

export const JobV1Schema = z
  .object({
    schemaVersion: SchemaVersionV1Schema,
    id: ResourceIdV1Schema,
    kind: NonEmptyStringV1Schema,
    state: JobStateV1Schema,
    idempotencyKey: ResourceIdV1Schema,
    attempt: RevisionV1Schema,
    progress: JobProgressV1Schema.optional(),
    createdAtUtcMs: UtcMsV1Schema,
    updatedAtUtcMs: UtcMsV1Schema
  })
  .strict()
  .superRefine((job, context) => {
    if (job.updatedAtUtcMs < job.createdAtUtcMs) {
      context.addIssue({
        code: 'custom',
        path: ['updatedAtUtcMs'],
        message: 'Job update time cannot precede creation.'
      });
    }
  });
