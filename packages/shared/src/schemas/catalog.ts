import { z } from 'zod';

const label = z.string().trim().min(1, 'Ingresá un nombre.').max(40, 'Máximo 40 caracteres.');
const emoji = z.string().trim().max(8).optional();
const color = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, 'Color hex inválido (ej. #C96442).')
  .optional();
const id = z.string().trim().min(1, 'Id requerido.');

// ── Categorías ──
export const categoryCreateSchema = z.object({ label, emoji, color }).strict();
export const categoryUpdateSchema = z.object({ label: label.optional(), emoji, color }).strict();

// ── Subcategorías ──
export const subcategoryCreateSchema = z.object({ categoryId: id, label, emoji }).strict();
export const subcategoryUpdateSchema = z.object({ label: label.optional(), emoji }).strict();

// ── Tarjetas ──
const brand = z.string().trim().max(20).optional();
export const cardCreateSchema = z.object({ label, brand }).strict();
export const cardUpdateSchema = z.object({ label: label.optional(), brand }).strict();

// ── Miembros (solo edición) ──
export const memberUpdateSchema = z.object({ label: label.optional(), color }).strict();

// ── Medios de pago ──
export const paymentMethodCreateSchema = z
  .object({ label, emoji, requiresCard: z.boolean().optional() })
  .strict();
export const paymentMethodUpdateSchema = z
  .object({ label: label.optional(), emoji, requiresCard: z.boolean().optional() })
  .strict();

// ── Archivar / desarchivar ──
export const archiveSchema = z.object({ archived: z.boolean() }).strict();

export type CategoryCreateInput = z.infer<typeof categoryCreateSchema>;
export type CategoryUpdateInput = z.infer<typeof categoryUpdateSchema>;
export type SubcategoryCreateInput = z.infer<typeof subcategoryCreateSchema>;
export type SubcategoryUpdateInput = z.infer<typeof subcategoryUpdateSchema>;
export type CardCreateInput = z.infer<typeof cardCreateSchema>;
export type CardUpdateInput = z.infer<typeof cardUpdateSchema>;
export type MemberUpdateInput = z.infer<typeof memberUpdateSchema>;
export type PaymentMethodCreateInput = z.infer<typeof paymentMethodCreateSchema>;
export type PaymentMethodUpdateInput = z.infer<typeof paymentMethodUpdateSchema>;
