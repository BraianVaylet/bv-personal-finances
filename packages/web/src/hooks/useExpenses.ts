import type { Expense, ExpenseCreateInput, ExpenseUpdateInput } from '@bv/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/apiClient';

export function useExpenses(yearMonth: string, enabled = true) {
  return useQuery({
    queryKey: ['expenses', yearMonth],
    enabled,
    queryFn: () =>
      api.get<{ expenses: Expense[] }>(`/months/${yearMonth}/expenses`).then((r) => r.expenses),
  });
}

export function useExpenseMutations(yearMonth: string) {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['expenses', yearMonth] });
    qc.invalidateQueries({ queryKey: ['summary', yearMonth] });
    qc.invalidateQueries({ queryKey: ['reports', yearMonth] });
  };
  const create = useMutation({
    mutationFn: (b: ExpenseCreateInput) =>
      api.post<{ expense: Expense }>(`/months/${yearMonth}/expenses`, b),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ id, ...b }: ExpenseUpdateInput & { id: string }) =>
      api.patch<{ expense: Expense }>(`/expenses/${id}`, b),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.del<void>(`/expenses/${id}`),
    onSuccess: invalidate,
  });
  return { create, update, remove };
}
