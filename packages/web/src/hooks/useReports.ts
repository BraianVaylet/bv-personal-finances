import type { CardTotal, CategoryTotal, GroupTotal, TagTotal } from '@bv/shared';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/apiClient';

export function useByCategory(yearMonth: string, enabled = true) {
  return useQuery({
    queryKey: ['reports', yearMonth, 'category'],
    enabled,
    queryFn: () =>
      api
        .get<{ totals: CategoryTotal[] }>(`/months/${yearMonth}/by-category`)
        .then((r) => r.totals),
  });
}

export function useByCard(yearMonth: string, enabled = true) {
  return useQuery({
    queryKey: ['reports', yearMonth, 'card'],
    enabled,
    queryFn: () =>
      api.get<{ totals: CardTotal[] }>(`/months/${yearMonth}/by-card`).then((r) => r.totals),
  });
}

export function useByTag(yearMonth: string, enabled = true) {
  return useQuery({
    queryKey: ['reports', yearMonth, 'tag'],
    enabled,
    queryFn: () =>
      api.get<{ totals: TagTotal[] }>(`/months/${yearMonth}/by-tag`).then((r) => r.totals),
  });
}

export function useGroupTotals(yearMonth: string, enabled = true) {
  return useQuery({
    queryKey: ['reports', yearMonth, 'groups'],
    enabled,
    queryFn: () =>
      api.get<{ groups: GroupTotal[] }>(`/months/${yearMonth}/groups`).then((r) => r.groups),
  });
}
