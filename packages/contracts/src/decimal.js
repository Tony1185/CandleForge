import { z } from 'zod';

// Decimal strings preserve provider precision; schemas validate syntax but never coerce or normalize.
export const DecimalStringV1Schema = z.string().regex(/^-?\d+(?:\.\d+)?$/);

export const NonNegativeDecimalStringV1Schema = z.string().regex(/^\d+(?:\.\d+)?$/);
