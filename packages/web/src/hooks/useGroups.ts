import type { Group, GroupCreateInput, GroupUpdateInput } from '@bv/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/apiClient';

export function useGroups() {
  return useQuery({
    queryKey: ['groups', 'all'],
    queryFn: () => api.get<{ groups: Group[] }>('/groups').then((r) => r.groups),
  });
}

export function useGroupMutations() {
  const qc = useQueryClient();
  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ['groups'] });
    qc.invalidateQueries({ queryKey: ['reports'] });
  };
  const create = useMutation({
    mutationFn: (b: GroupCreateInput) => api.post<{ group: Group }>('/groups', b),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ id, ...b }: GroupUpdateInput & { id: string }) =>
      api.patch<{ group: Group }>(`/groups/${id}`, b),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.del<void>(`/groups/${id}`),
    onSuccess: invalidate,
  });
  return { create, update, remove };
}
