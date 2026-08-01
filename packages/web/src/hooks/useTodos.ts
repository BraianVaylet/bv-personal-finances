import type { Todo, TodoCreateInput, TodoUpdateInput } from '@bv/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/apiClient';

const KEY = ['todos'];

export function useTodos() {
  return useQuery({
    queryKey: KEY,
    queryFn: () => api.get<{ todos: Todo[] }>('/todos').then((r) => r.todos),
  });
}

export function useTodoMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: KEY });

  /** Aplica un cambio al cache y devuelve el snapshot previo para el rollback. */
  async function optimistic(next: (prev: Todo[]) => Todo[]) {
    await qc.cancelQueries({ queryKey: KEY });
    const previous = qc.getQueryData<Todo[]>(KEY);
    if (previous) qc.setQueryData<Todo[]>(KEY, next(previous));
    return { previous };
  }
  const rollback = (_e: unknown, _v: unknown, ctx?: { previous?: Todo[] }) => {
    if (ctx?.previous) qc.setQueryData(KEY, ctx.previous);
  };

  const create = useMutation({
    mutationFn: (b: TodoCreateInput) => api.post<{ todo: Todo }>('/todos', b),
    onSuccess: invalidate,
  });

  // Tildar es la interacción más frecuente del checklist: se pinta al toque y
  // se revierte si el server rechaza.
  const update = useMutation({
    mutationFn: ({ id, ...b }: TodoUpdateInput & { id: string }) =>
      api.patch<{ todo: Todo }>(`/todos/${id}`, b),
    onMutate: ({ id, ...patch }) => {
      // Los `undefined` no deben pisar el valor cacheado (mismo criterio que el PATCH).
      const defined = Object.fromEntries(
        Object.entries(patch).filter(([, v]) => v !== undefined),
      ) as Partial<Todo>;
      return optimistic((prev) => prev.map((t) => (t.id === id ? { ...t, ...defined } : t)));
    },
    onError: rollback,
    onSettled: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) => api.del<void>(`/todos/${id}`),
    onSuccess: invalidate,
  });

  const reorder = useMutation({
    mutationFn: (ids: string[]) => api.post<{ todos: Todo[] }>('/todos/reorder', { ids }),
    onMutate: (ids) =>
      optimistic((prev) => {
        const byId = new Map(prev.map((t) => [t.id, t]));
        return ids.flatMap((id) => {
          const t = byId.get(id);
          return t ? [t] : [];
        });
      }),
    onError: rollback,
    onSettled: invalidate,
  });

  return { create, update, remove, reorder };
}
