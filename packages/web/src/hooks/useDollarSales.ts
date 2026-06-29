import type { DollarSale, DollarSaleCreateInput, DollarSaleUpdateInput } from '@bv/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/apiClient';

export function useDollarSales(yearMonth: string, enabled = true) {
  return useQuery({
    queryKey: ['dollarSales', yearMonth],
    enabled,
    queryFn: () =>
      api
        .get<{ dollarSales: DollarSale[] }>(`/months/${yearMonth}/dollar-sales`)
        .then((r) => r.dollarSales),
  });
}

export function useDollarSaleMutations(yearMonth: string) {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['dollarSales', yearMonth] });
    qc.invalidateQueries({ queryKey: ['summary', yearMonth] });
  };
  const create = useMutation({
    mutationFn: (b: DollarSaleCreateInput) =>
      api.post<{ dollarSale: DollarSale }>(`/months/${yearMonth}/dollar-sales`, b),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ id, ...b }: DollarSaleUpdateInput & { id: string }) =>
      api.patch<{ dollarSale: DollarSale }>(`/dollar-sales/${id}`, b),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.del<void>(`/dollar-sales/${id}`),
    onSuccess: invalidate,
  });
  return { create, update, remove };
}
