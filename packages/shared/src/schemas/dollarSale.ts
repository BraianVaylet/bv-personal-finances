import { z } from 'zod';

const positiveCents = z.number().int().positive();

export const dollarSaleCreateSchema = z
  .object({
    date: z.number().int().positive(),
    usdAmount: positiveCents,
    arsObtained: positiveCents,
    note: z.string().trim().max(200).optional(),
  })
  .strict();

export const dollarSaleUpdateSchema = z
  .object({
    date: z.number().int().positive().optional(),
    usdAmount: positiveCents.optional(),
    arsObtained: positiveCents.optional(),
    note: z.string().trim().max(200).nullable().optional(),
  })
  .strict();

export type DollarSaleCreateInput = z.infer<typeof dollarSaleCreateSchema>;
export type DollarSaleUpdateInput = z.infer<typeof dollarSaleUpdateSchema>;
