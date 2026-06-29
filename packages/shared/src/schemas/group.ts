import { z } from 'zod';

const selectorSchema = z
  .object({
    type: z.enum(['category', 'subcategory', 'tag']),
    refId: z.string().trim().min(1).optional(),
    value: z.string().trim().min(1).optional(),
  })
  .strict()
  .refine((s) => (s.type === 'tag' ? !!s.value : !!s.refId), {
    message: 'Selector inválido: falta refId o value según el tipo.',
  });

const name = z.string().trim().min(1, 'Ingresá un nombre.').max(40);
const emoji = z.string().trim().max(8).optional();

export const groupCreateSchema = z
  .object({
    name,
    emoji,
    selectors: z.array(selectorSchema).min(1, 'Agregá al menos un selector.'),
  })
  .strict();

export const groupUpdateSchema = z
  .object({
    name: name.optional(),
    emoji,
    selectors: z.array(selectorSchema).min(1).optional(),
  })
  .strict();

export type GroupSelectorInput = z.infer<typeof selectorSchema>;
export type GroupCreateInput = z.infer<typeof groupCreateSchema>;
export type GroupUpdateInput = z.infer<typeof groupUpdateSchema>;
