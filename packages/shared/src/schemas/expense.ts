import { z } from 'zod';
import { CURRENCIES, PAYMENT_METHODS } from '../constants';

const amount = z.number().int().positive('El monto debe ser mayor a 0.');
const currency = z.enum(CURRENCIES);
const paymentMethod = z.enum(PAYMENT_METHODS);
const id = z.string().trim().min(1, 'Id requerido.');
const date = z.number().int().positive();
const description = z.string().trim().max(200);
const tag = z.string().trim().max(40);

export const expenseCreateSchema = z
  .object({
    date,
    categoryId: id,
    subcategoryId: id.optional(),
    amount,
    currency,
    description: description.optional(),
    paidBy: z.string().trim().min(1, 'Indicá quién pagó.'),
    paymentMethod,
    cardId: id.optional(),
    tag: tag.optional(),
  })
  .strict()
  .refine((d) => d.paymentMethod !== 'credito' || !!d.cardId, {
    path: ['cardId'],
    message: 'Elegí la tarjeta para pagos con crédito.',
  });

// Update: todo opcional; los campos opcionales aceptan null para limpiarlos.
export const expenseUpdateSchema = z
  .object({
    date: date.optional(),
    categoryId: id.optional(),
    subcategoryId: id.nullable().optional(),
    amount: amount.optional(),
    currency: currency.optional(),
    description: description.nullable().optional(),
    paidBy: z.string().trim().min(1).optional(),
    paymentMethod: paymentMethod.optional(),
    cardId: id.nullable().optional(),
    tag: tag.nullable().optional(),
  })
  .strict();

export type ExpenseCreateInput = z.infer<typeof expenseCreateSchema>;
export type ExpenseUpdateInput = z.infer<typeof expenseUpdateSchema>;
