import { z } from 'zod';
import { CURRENCIES } from '../constants';

const amount = z.number().int().positive('El monto debe ser mayor a 0.');
const id = z.string().trim().min(1);
const paymentMethod = z.string().trim().min(1, 'Elegí un medio de pago.');

export const recurringCreateSchema = z
  .object({
    categoryId: id,
    subcategoryId: id.optional(),
    amount,
    currency: z.enum(CURRENCIES),
    description: z.string().trim().max(200).optional(),
    paidBy: z.string().trim().min(1, 'Indicá quién paga.'),
    paymentMethod,
    cardId: id.optional(),
    tag: z.string().trim().max(40).regex(/^\S*$/, 'El tag no puede tener espacios.').optional(),
    active: z.boolean().optional(),
  })
  .strict();

export const recurringUpdateSchema = z
  .object({
    categoryId: id.optional(),
    subcategoryId: id.nullable().optional(),
    amount: amount.optional(),
    currency: z.enum(CURRENCIES).optional(),
    description: z.string().trim().max(200).nullable().optional(),
    paidBy: z.string().trim().min(1).optional(),
    paymentMethod: paymentMethod.optional(),
    cardId: id.nullable().optional(),
    tag: z
      .string()
      .trim()
      .max(40)
      .regex(/^\S*$/, 'El tag no puede tener espacios.')
      .nullable()
      .optional(),
    active: z.boolean().optional(),
  })
  .strict();

export type RecurringCreateInput = z.infer<typeof recurringCreateSchema>;
export type RecurringUpdateInput = z.infer<typeof recurringUpdateSchema>;
