import type { RecurringCreateInput, RecurringExpense, RecurringUpdateInput } from '@bv/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/apiClient';

export function useRecurring() {
  return useQuery({
    queryKey: ['recurring'],
    queryFn: () =>
      api.get<{ recurring: RecurringExpense[] }>('/recurring').then((r) => r.recurring),
  });
}

export function useRecurringMutations() {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: ['recurring'] });
  const create = useMutation({
    mutationFn: (b: RecurringCreateInput) =>
      api.post<{ recurring: RecurringExpense }>('/recurring', b),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ id, ...b }: RecurringUpdateInput & { id: string }) =>
      api.patch<{ recurring: RecurringExpense }>(`/recurring/${id}`, b),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.del<void>(`/recurring/${id}`),
    onSuccess: invalidate,
  });
  return { create, update, remove };
}
