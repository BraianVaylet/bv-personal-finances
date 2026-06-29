import type { Summary } from '@bv/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/apiClient';

export function useSummary(yearMonth: string, enabled = true) {
  return useQuery({
    queryKey: ['summary', yearMonth],
    enabled,
    queryFn: () =>
      api.get<{ summary: Summary }>(`/months/${yearMonth}/summary`).then((r) => r.summary),
  });
}
