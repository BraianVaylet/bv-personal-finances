import type { Month, MonthCreateInput, MonthUpdateInput } from '@bv/shared';
import { currentYearMonth } from '@bv/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { api } from '../lib/apiClient';

export function useMonths() {
  return useQuery({
    queryKey: ['months'],
    queryFn: () => api.get<{ months: Month[] }>('/months').then((r) => r.months),
  });
}

export function useCreateMonth() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (b: MonthCreateInput) => api.post<{ month: Month }>('/months', b),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['months'] }),
  });
}

export function useUpdateMonth() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ yearMonth, ...patch }: MonthUpdateInput & { yearMonth: string }) =>
      api.patch<{ month: Month }>(`/months/${yearMonth}`, patch),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['months'] });
      qc.invalidateQueries({ queryKey: ['summary', vars.yearMonth] });
    },
  });
}

const MONTH_KEY = 'bv-month';

/** Mes seleccionado, persistido en localStorage. Default: mes actual. */
export function useSelectedMonth(): [string, (ym: string) => void] {
  const [ym, setYm] = useState<string>(() => localStorage.getItem(MONTH_KEY) ?? currentYearMonth());
  const set = useCallback((v: string) => {
    localStorage.setItem(MONTH_KEY, v);
    setYm(v);
  }, []);
  return [ym, set];
}
