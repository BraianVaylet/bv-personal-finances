import type { TrendPoint } from '@bv/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/apiClient';

/** Serie histórica (por defecto: últimos 6 meses hasta el actual). */
export function useTrend(enabled = true) {
  return useQuery({
    queryKey: ['trend'],
    enabled,
    queryFn: () => api.get<{ trend: TrendPoint[] }>('/reports/trend').then((r) => r.trend),
  });
}
