import { z } from 'zod';
import {
  JsonValueV1Schema,
  NonEmptyStringV1Schema,
  ResourceIdV1Schema,
  RevisionV1Schema,
  SchemaVersionV1Schema,
  UtcMsV1Schema
} from './primitives.js';

export const WorkspaceRevisionV1Schema = z
  .object({
    schemaVersion: SchemaVersionV1Schema,
    workspaceId: ResourceIdV1Schema,
    revision: RevisionV1Schema,
    name: NonEmptyStringV1Schema,
    document: JsonValueV1Schema,
    createdAtUtcMs: UtcMsV1Schema,
    updatedAtUtcMs: UtcMsV1Schema
  })
  .strict()
  .superRefine((workspace, context) => {
    if (workspace.updatedAtUtcMs < workspace.createdAtUtcMs) {
      context.addIssue({
        code: 'custom',
        path: ['updatedAtUtcMs'],
        message: 'Workspace update time cannot precede creation.'
      });
    }
  });
