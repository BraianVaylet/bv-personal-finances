import type {
  CardCreateInput,
  CardUpdateInput,
  Catalog,
  Category,
  CategoryCreateInput,
  CategoryUpdateInput,
  CreditCard,
  Subcategory,
  SubcategoryCreateInput,
  SubcategoryUpdateInput,
} from '@bv/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/apiClient';

/** Catálogo no archivado para hidratar formularios (fases siguientes). */
export function useCatalog() {
  return useQuery({ queryKey: ['catalog'], queryFn: () => api.get<Catalog>('/catalog') });
}

function useInvalidateCatalog() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: ['catalog'] });
    qc.invalidateQueries({ queryKey: ['categories'] });
    qc.invalidateQueries({ queryKey: ['subcategories'] });
    qc.invalidateQueries({ queryKey: ['cards'] });
  };
}

export function useCategoriesAdmin() {
  const invalidate = useInvalidateCatalog();
  const list = useQuery({
    queryKey: ['categories', 'all'],
    queryFn: () =>
      api
        .get<{ categories: Category[] }>('/categories?includeArchived=true')
        .then((r) => r.categories),
  });
  const create = useMutation({
    mutationFn: (b: CategoryCreateInput) => api.post('/categories', b),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ id, ...b }: CategoryUpdateInput & { id: string }) =>
      api.patch(`/categories/${id}`, b),
    onSuccess: invalidate,
  });
  const archive = useMutation({
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) =>
      api.post(`/categories/${id}/archive`, { archived }),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.del(`/categories/${id}`),
    onSuccess: invalidate,
  });
  return { list, create, update, archive, remove };
}

export function useSubcategoriesAdmin(categoryId: string | undefined) {
  const invalidate = useInvalidateCatalog();
  const list = useQuery({
    queryKey: ['subcategories', categoryId ?? 'none'],
    enabled: !!categoryId,
    queryFn: () =>
      api
        .get<{ subcategories: Subcategory[] }>(
          `/subcategories?includeArchived=true&categoryId=${categoryId}`,
        )
        .then((r) => r.subcategories),
  });
  const create = useMutation({
    mutationFn: (b: SubcategoryCreateInput) => api.post('/subcategories', b),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ id, ...b }: SubcategoryUpdateInput & { id: string }) =>
      api.patch(`/subcategories/${id}`, b),
    onSuccess: invalidate,
  });
  const archive = useMutation({
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) =>
      api.post(`/subcategories/${id}/archive`, { archived }),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.del(`/subcategories/${id}`),
    onSuccess: invalidate,
  });
  return { list, create, update, archive, remove };
}

export function useCardsAdmin() {
  const invalidate = useInvalidateCatalog();
  const list = useQuery({
    queryKey: ['cards', 'all'],
    queryFn: () =>
      api.get<{ cards: CreditCard[] }>('/cards?includeArchived=true').then((r) => r.cards),
  });
  const create = useMutation({
    mutationFn: (b: CardCreateInput) => api.post('/cards', b),
    onSuccess: invalidate,
  });
  const update = useMutation({
    mutationFn: ({ id, ...b }: CardUpdateInput & { id: string }) => api.patch(`/cards/${id}`, b),
    onSuccess: invalidate,
  });
  const archive = useMutation({
    mutationFn: ({ id, archived }: { id: string; archived: boolean }) =>
      api.post(`/cards/${id}/archive`, { archived }),
    onSuccess: invalidate,
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.del(`/cards/${id}`),
    onSuccess: invalidate,
  });
  return { list, create, update, archive, remove };
}
