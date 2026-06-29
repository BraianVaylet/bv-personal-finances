import { z } from 'zod';
import { YEAR_MONTH_RE } from '../date';

export const yearMonthSchema = z.string().regex(YEAR_MONTH_RE, 'Formato AAAA-MM (ej. 2026-06).');

const cents = z.number().int();

export const monthCreateSchema = z.object({ yearMonth: yearMonthSchema }).strict();

export const monthUpdateSchema = z
  .object({
    restoManualArs: cents.optional(),
    restoManualUsd: cents.optional(),
    status: z.enum(['open', 'closed']).optional(),
    note: z.string().trim().max(500).optional(),
  })
  .strict();

export type MonthCreateInput = z.infer<typeof monthCreateSchema>;
export type MonthUpdateInput = z.infer<typeof monthUpdateSchema>;
