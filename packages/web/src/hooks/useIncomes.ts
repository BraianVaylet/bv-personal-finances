import type { Income, IncomeCreateInput, IncomeUpdateInput } from '@bv/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/apiClient';

export function useIncomes(yearMonth: string, enabled = true) {
  return useQuery({
    queryKey: ['incomes', yearMonth],
    enabled,
    queryFn: () =>
      api.get<{ incomes: Income[] }>(`/months/${yearMonth}/incomes`).then((r) => r.incomes),
  });
}

export function useIncomeMutations(yearMonth: string) {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['incomes', yearMonth] });
    qc.invalidateQueries({ queryKey: ['summary', yearMonth] });
  };
  const create = useMutation({
    mutationFn: (b: IncomeCreateInput) =>
      api.post<{ income: Income }>(`/months/${yearMonth}/incomes`, b),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ id, ...b }: IncomeUpdateInput & { id: string }) =>
      api.patch<{ income: Income }>(`/incomes/${id}`, b),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.del<void>(`/incomes/${id}`),
    onSuccess: invalidate,
  });
  return { create, update, remove };
}
