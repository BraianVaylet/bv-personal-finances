import { z } from 'zod';
import { CURRENCIES } from '../constants';

const amount = z.number().int().positive('El monto debe ser mayor a 0.');
const currency = z.enum(CURRENCIES);
const paymentMethod = z.string().trim().min(1, 'Elegí un medio de pago.');
const id = z.string().trim().min(1, 'Id requerido.');
const date = z.number().int().positive();
const description = z.string().trim().max(200);
const tag = z.string().trim().max(40).regex(/^\S*$/, 'El tag no puede tener espacios.');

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
  .strict();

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
