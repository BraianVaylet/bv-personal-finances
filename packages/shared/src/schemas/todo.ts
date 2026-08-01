import { z } from 'zod';

const title = z.string().trim().min(1, 'Escribí la tarea.').max(120);
const notes = z.string().trim().max(500);
const id = z.string().trim().min(1);

export const todoCreateSchema = z
  .object({
    title,
    notes: notes.optional(),
  })
  .strict();

export const todoUpdateSchema = z
  .object({
    title: title.optional(),
    notes: notes.nullable().optional(),
    done: z.boolean().optional(),
  })
  .strict();

/**
 * Reordenamiento: la lista completa de ids en el orden deseado. Mandar el set
 * entero (y no un "moveTo") deja el `sort` denso y evita que dos clientes que
 * mueven ítems distintos terminen con posiciones repetidas.
 */
export const todoReorderSchema = z
  .object({
    ids: z.array(id).min(1, 'Mandá al menos un id.'),
  })
  .strict();

export type TodoCreateInput = z.infer<typeof todoCreateSchema>;
export type TodoUpdateInput = z.infer<typeof todoUpdateSchema>;
export type TodoReorderInput = z.infer<typeof todoReorderSchema>;
