import { z } from 'zod';

const cents = z.number().int().nonnegative();

export const incomeCreateSchema = z
  .object({
    type: z.enum(['salary', 'other']),
    member: z.string().trim().min(1).optional(),
    description: z.string().trim().max(200).optional(),
    amountArs: cents.default(0),
    amountUsd: cents.default(0),
  })
  .strict()
  .refine((d) => d.type !== 'salary' || !!d.member, {
    path: ['member'],
    message: 'Indicá la persona.',
  })
  .refine((d) => d.type !== 'other' || !!d.description, {
    path: ['description'],
    message: 'Ingresá una descripción.',
  })
  .refine((d) => d.amountArs > 0 || d.amountUsd > 0, {
    path: ['amountArs'],
    message: 'Ingresá un monto en ARS o USD.',
  });

export const incomeUpdateSchema = z
  .object({
    member: z.string().trim().min(1).optional(),
    description: z.string().trim().max(200).nullable().optional(),
    amountArs: cents.optional(),
    amountUsd: cents.optional(),
  })
  .strict();

export type IncomeCreateInput = z.infer<typeof incomeCreateSchema>;
export type IncomeUpdateInput = z.infer<typeof incomeUpdateSchema>;
