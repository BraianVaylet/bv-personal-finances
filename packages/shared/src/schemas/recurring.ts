import { z } from 'zod';
import { CURRENCIES, PAYMENT_METHODS } from '../constants';

const amount = z.number().int().positive('El monto debe ser mayor a 0.');
const id = z.string().trim().min(1);

export const recurringCreateSchema = z
  .object({
    categoryId: id,
    subcategoryId: id.optional(),
    amount,
    currency: z.enum(CURRENCIES),
    description: z.string().trim().max(200).optional(),
    paidBy: z.string().trim().min(1, 'Indicá quién paga.'),
    paymentMethod: z.enum(PAYMENT_METHODS),
    cardId: id.optional(),
    tag: z.string().trim().max(40).optional(),
    active: z.boolean().optional(),
  })
  .strict()
  .refine((d) => d.paymentMethod !== 'credito' || !!d.cardId, {
    path: ['cardId'],
    message: 'Elegí la tarjeta para pagos con crédito.',
  });

export const recurringUpdateSchema = z
  .object({
    categoryId: id.optional(),
    subcategoryId: id.nullable().optional(),
    amount: amount.optional(),
    currency: z.enum(CURRENCIES).optional(),
    description: z.string().trim().max(200).nullable().optional(),
    paidBy: z.string().trim().min(1).optional(),
    paymentMethod: z.enum(PAYMENT_METHODS).optional(),
    cardId: id.nullable().optional(),
    tag: z.string().trim().max(40).nullable().optional(),
    active: z.boolean().optional(),
  })
  .strict();

export type RecurringCreateInput = z.infer<typeof recurringCreateSchema>;
export type RecurringUpdateInput = z.infer<typeof recurringUpdateSchema>;
