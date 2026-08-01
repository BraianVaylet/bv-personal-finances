import type { Todo, TodoCreateInput, TodoReorderInput, TodoUpdateInput } from '@bv/shared';
import { notFound, validationError } from '../lib/errors';
import type { TodoRepo } from '../repositories/todoRepo';

export function createTodoService(todos: TodoRepo) {
  return {
    list: () => todos.list(),

    create: (input: TodoCreateInput): Promise<Todo> =>
      todos.create({ title: input.title, notes: input.notes ?? null }),

    async update(id: string, patch: TodoUpdateInput): Promise<Todo> {
      // `doneAt` lo sella el servidor: el cliente sólo manda el booleano.
      const doneAt = patch.done === undefined ? undefined : patch.done ? Date.now() : null;
      const updated = await todos.update(id, { ...patch, doneAt });
      if (!updated) throw notFound('Pendiente no encontrado.');
      return updated;
    },

    async remove(id: string): Promise<void> {
      if (!(await todos.remove(id))) throw notFound('Pendiente no encontrado.');
    },

    /**
     * Reordena el checklist. Exige el set completo de ids sin repetidos: así el
     * `sort` queda denso (0..n-1) y un cliente con la lista desactualizada falla
     * con 422 en vez de dejar posiciones inconsistentes.
     */
    async reorder(input: TodoReorderInput): Promise<Todo[]> {
      const current = await todos.list();
      const unique = new Set(input.ids);
      const known = new Set(current.map((t) => t.id));
      const sameSet =
        unique.size === input.ids.length &&
        unique.size === known.size &&
        input.ids.every((id) => known.has(id));
      if (!sameSet) {
        throw validationError('El orden debe incluir todos los pendientes exactamente una vez.');
      }
      await todos.reorder(input.ids);
      return todos.list();
    },
  };
}

export type TodoService = ReturnType<typeof createTodoService>;
