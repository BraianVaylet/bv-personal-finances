import { yearMonthSchema } from '@bv/shared';
import type { Context } from 'hono';
import { isValidObjectId } from 'mongoose';
import type { ZodTypeAny, z } from 'zod';
import { validationError } from '../lib/errors';

/** Valida un id de path como ObjectId de Mongo. */
export function parseObjectId(value: string | undefined): string {
  if (!value || !isValidObjectId(value)) throw validationError('Id inválido.');
  return value;
}

/** Valida un parámetro de mes (AAAA-MM) con el schema compartido FE/BE. */
export function parseYearMonth(value: string | undefined): string {
  const parsed = yearMonthSchema.safeParse(value);
  if (!parsed.success) throw validationError('Mes inválido (AAAA-MM).');
  return parsed.data;
}

/** Parsea y valida el body JSON con un schema Zod; arma 422 uniforme. */
export async function parseBody<T extends ZodTypeAny>(c: Context, schema: T): Promise<z.infer<T>> {
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    throw validationError('El cuerpo debe ser JSON válido.');
  }
  const result = schema.safeParse(raw);
  if (!result.success) {
    const details = result.error.issues.map((i) => ({
      path: i.path.join('.'),
      message: i.message,
    }));
    throw validationError('Revisá los campos marcados.', details);
  }
  return result.data;
}
