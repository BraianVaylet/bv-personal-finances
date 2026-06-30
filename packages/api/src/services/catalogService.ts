import type {
  CardCreateInput,
  CardUpdateInput,
  Catalog,
  CategoryCreateInput,
  CategoryUpdateInput,
  MemberUpdateInput,
  PaymentMethodCreateInput,
  PaymentMethodUpdateInput,
  SubcategoryCreateInput,
  SubcategoryUpdateInput,
} from '@bv/shared';
import { conflict, notFound } from '../lib/errors';
import type {
  CardRepo,
  CategoryRepo,
  MemberRepo,
  PaymentMethodRepo,
  SubcategoryRepo,
} from '../repositories/catalogRepos';
import type { UsageRepo } from '../repositories/usageRepo';

/** Genera una key estable desde un label (sin acentos ni símbolos). */
function slugify(label: string): string {
  return label
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export interface CatalogRepos {
  categories: CategoryRepo;
  subcategories: SubcategoryRepo;
  cards: CardRepo;
  members: MemberRepo;
  paymentMethods: PaymentMethodRepo;
  usage: UsageRepo;
}

export function createCatalogService(repos: CatalogRepos) {
  const { categories, subcategories, cards, members, paymentMethods, usage } = repos;

  return {
    async getCatalog(): Promise<Catalog> {
      const [cat, sub, crd, mem, pm] = await Promise.all([
        categories.list(false),
        subcategories.list({ includeArchived: false }),
        cards.list(false),
        members.list(false),
        paymentMethods.list(false),
      ]);
      return {
        categories: cat,
        subcategories: sub,
        cards: crd,
        members: mem,
        paymentMethods: pm,
      };
    },

    categories: {
      list: (includeArchived: boolean) => categories.list(includeArchived),
      create: (input: CategoryCreateInput) => categories.create(input),
      async update(id: string, patch: CategoryUpdateInput) {
        const updated = await categories.update(id, patch);
        if (!updated) throw notFound('Categoría no encontrada.');
        return updated;
      },
      async setArchived(id: string, archived: boolean) {
        const updated = await categories.setArchived(id, archived);
        if (!updated) throw notFound('Categoría no encontrada.');
        return updated;
      },
      async remove(id: string) {
        // Regla: solo se borra si nunca se usó. Si no → archivar.
        if ((await subcategories.countByCategory(id)) > 0) {
          throw conflict('La categoría tiene subcategorías. Archivala en lugar de borrarla.');
        }
        if ((await usage.expensesByCategory(id)) > 0) {
          throw conflict('La categoría está en uso en gastos. Archivala en lugar de borrarla.');
        }
        if (!(await categories.remove(id))) throw notFound('Categoría no encontrada.');
      },
    },

    subcategories: {
      list: (opts: { categoryId?: string; includeArchived?: boolean }) => subcategories.list(opts),
      create: (input: SubcategoryCreateInput) => subcategories.create(input),
      async update(id: string, patch: SubcategoryUpdateInput) {
        const updated = await subcategories.update(id, patch);
        if (!updated) throw notFound('Subcategoría no encontrada.');
        return updated;
      },
      async setArchived(id: string, archived: boolean) {
        const updated = await subcategories.setArchived(id, archived);
        if (!updated) throw notFound('Subcategoría no encontrada.');
        return updated;
      },
      async remove(id: string) {
        if ((await usage.expensesBySubcategory(id)) > 0) {
          throw conflict('La subcategoría está en uso en gastos. Archivala en lugar de borrarla.');
        }
        if (!(await subcategories.remove(id))) throw notFound('Subcategoría no encontrada.');
      },
    },

    cards: {
      list: (includeArchived: boolean) => cards.list(includeArchived),
      create: (input: CardCreateInput) => cards.create(input),
      async update(id: string, patch: CardUpdateInput) {
        const updated = await cards.update(id, patch);
        if (!updated) throw notFound('Tarjeta no encontrada.');
        return updated;
      },
      async setArchived(id: string, archived: boolean) {
        const updated = await cards.setArchived(id, archived);
        if (!updated) throw notFound('Tarjeta no encontrada.');
        return updated;
      },
      async remove(id: string) {
        if ((await usage.expensesByCard(id)) > 0) {
          throw conflict('La tarjeta está en uso en gastos. Archivala en lugar de borrarla.');
        }
        if (!(await cards.remove(id))) throw notFound('Tarjeta no encontrada.');
      },
    },

    members: {
      list: (includeArchived: boolean) => members.list(includeArchived),
      async update(key: string, patch: MemberUpdateInput) {
        const updated = await members.update(key, patch);
        if (!updated) throw notFound('Miembro no encontrado.');
        return updated;
      },
    },

    paymentMethods: {
      list: (includeArchived: boolean) => paymentMethods.list(includeArchived),
      create(input: PaymentMethodCreateInput) {
        const key = slugify(input.label) || `m-${Date.now().toString(36)}`;
        return paymentMethods.create({
          key,
          label: input.label,
          emoji: input.emoji,
          requiresCard: input.requiresCard ?? false,
        });
      },
      async update(id: string, patch: PaymentMethodUpdateInput) {
        const updated = await paymentMethods.update(id, patch);
        if (!updated) throw notFound('Medio de pago no encontrado.');
        return updated;
      },
      async setArchived(id: string, archived: boolean) {
        const updated = await paymentMethods.setArchived(id, archived);
        if (!updated) throw notFound('Medio de pago no encontrado.');
        return updated;
      },
      async remove(id: string) {
        const pm = await paymentMethods.findById(id);
        if (!pm) throw notFound('Medio de pago no encontrado.');
        if ((await usage.expensesByMethod(pm.key)) > 0) {
          throw conflict('El medio de pago está en uso en gastos. Archivalo en lugar de borrarlo.');
        }
        if (!(await paymentMethods.remove(id))) throw notFound('Medio de pago no encontrado.');
      },
    },
  };
}

export type CatalogService = ReturnType<typeof createCatalogService>;
