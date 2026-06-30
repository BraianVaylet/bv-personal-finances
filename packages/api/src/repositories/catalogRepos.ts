import type { Category, CreditCard, Member, PaymentMethodDef, Subcategory } from '@bv/shared';
import {
  Card,
  Category as CategoryModel,
  Member as MemberModel,
  PaymentMethod as PaymentMethodModel,
  Subcategory as SubcategoryModel,
} from '../db/models';
import { now } from '../lib/time';

// biome-ignore lint/suspicious/noExplicitAny: docs lean de Mongoose sin tipos generados
type Lean = any;

function cleanPatch<T extends object>(patch: T): Partial<T> {
  const out: Partial<T> = {};
  for (const [k, v] of Object.entries(patch)) {
    if (v !== undefined) (out as Record<string, unknown>)[k] = v;
  }
  return out;
}

// ── Categorías ──
function toCategory(d: Lean): Category {
  return {
    id: String(d._id),
    label: d.label,
    emoji: d.emoji ?? null,
    color: d.color ?? null,
    sort: d.sort ?? 0,
    archivedAt: d.archivedAt ?? null,
  };
}

export function createCategoryRepo() {
  return {
    async list(includeArchived = false): Promise<Category[]> {
      const filter = includeArchived ? {} : { archivedAt: null };
      const docs = await CategoryModel.find(filter).sort({ sort: 1, label: 1 }).lean();
      return docs.map(toCategory);
    },
    async findById(id: string): Promise<Category | null> {
      const d = await CategoryModel.findById(id).lean();
      return d ? toCategory(d) : null;
    },
    async create(input: { label: string; emoji?: string; color?: string }): Promise<Category> {
      const sort = await CategoryModel.countDocuments();
      const d = await CategoryModel.create({ ...cleanPatch(input), sort });
      return toCategory(d);
    },
    async update(
      id: string,
      patch: { label?: string; emoji?: string; color?: string },
    ): Promise<Category | null> {
      const d = await CategoryModel.findByIdAndUpdate(id, cleanPatch(patch), { new: true }).lean();
      return d ? toCategory(d) : null;
    },
    async setArchived(id: string, archived: boolean): Promise<Category | null> {
      const d = await CategoryModel.findByIdAndUpdate(
        id,
        { archivedAt: archived ? now() : null },
        { new: true },
      ).lean();
      return d ? toCategory(d) : null;
    },
    async remove(id: string): Promise<boolean> {
      const res = await CategoryModel.deleteOne({ _id: id });
      return res.deletedCount === 1;
    },
  };
}

// ── Subcategorías ──
function toSubcategory(d: Lean): Subcategory {
  return {
    id: String(d._id),
    categoryId: String(d.categoryId),
    label: d.label,
    emoji: d.emoji ?? null,
    sort: d.sort ?? 0,
    archivedAt: d.archivedAt ?? null,
  };
}

export function createSubcategoryRepo() {
  return {
    async list(
      opts: { categoryId?: string; includeArchived?: boolean } = {},
    ): Promise<Subcategory[]> {
      const filter: Record<string, unknown> = {};
      if (opts.categoryId) filter.categoryId = opts.categoryId;
      if (!opts.includeArchived) filter.archivedAt = null;
      const docs = await SubcategoryModel.find(filter).sort({ sort: 1, label: 1 }).lean();
      return docs.map(toSubcategory);
    },
    async findById(id: string): Promise<Subcategory | null> {
      const d = await SubcategoryModel.findById(id).lean();
      return d ? toSubcategory(d) : null;
    },
    async countByCategory(categoryId: string): Promise<number> {
      return SubcategoryModel.countDocuments({ categoryId });
    },
    async create(input: {
      categoryId: string;
      label: string;
      emoji?: string;
    }): Promise<Subcategory> {
      const sort = await SubcategoryModel.countDocuments({ categoryId: input.categoryId });
      const d = await SubcategoryModel.create({ ...cleanPatch(input), sort });
      return toSubcategory(d);
    },
    async update(
      id: string,
      patch: { label?: string; emoji?: string },
    ): Promise<Subcategory | null> {
      const d = await SubcategoryModel.findByIdAndUpdate(id, cleanPatch(patch), {
        new: true,
      }).lean();
      return d ? toSubcategory(d) : null;
    },
    async setArchived(id: string, archived: boolean): Promise<Subcategory | null> {
      const d = await SubcategoryModel.findByIdAndUpdate(
        id,
        { archivedAt: archived ? now() : null },
        { new: true },
      ).lean();
      return d ? toSubcategory(d) : null;
    },
    async remove(id: string): Promise<boolean> {
      const res = await SubcategoryModel.deleteOne({ _id: id });
      return res.deletedCount === 1;
    },
  };
}

// ── Tarjetas ──
function toCard(d: Lean): CreditCard {
  return {
    id: String(d._id),
    label: d.label,
    brand: d.brand ?? null,
    sort: d.sort ?? 0,
    archivedAt: d.archivedAt ?? null,
  };
}

export function createCardRepo() {
  return {
    async list(includeArchived = false): Promise<CreditCard[]> {
      const filter = includeArchived ? {} : { archivedAt: null };
      const docs = await Card.find(filter).sort({ sort: 1, label: 1 }).lean();
      return docs.map(toCard);
    },
    async findById(id: string): Promise<CreditCard | null> {
      const d = await Card.findById(id).lean();
      return d ? toCard(d) : null;
    },
    async create(input: { label: string; brand?: string }): Promise<CreditCard> {
      const sort = await Card.countDocuments();
      const d = await Card.create({ ...cleanPatch(input), sort });
      return toCard(d);
    },
    async update(
      id: string,
      patch: { label?: string; brand?: string },
    ): Promise<CreditCard | null> {
      const d = await Card.findByIdAndUpdate(id, cleanPatch(patch), { new: true }).lean();
      return d ? toCard(d) : null;
    },
    async setArchived(id: string, archived: boolean): Promise<CreditCard | null> {
      const d = await Card.findByIdAndUpdate(
        id,
        { archivedAt: archived ? now() : null },
        { new: true },
      ).lean();
      return d ? toCard(d) : null;
    },
    async remove(id: string): Promise<boolean> {
      const res = await Card.deleteOne({ _id: id });
      return res.deletedCount === 1;
    },
  };
}

// ── Miembros (solo lista + edición) ──
function toMember(d: Lean): Member {
  return {
    id: String(d._id),
    key: d.key,
    label: d.label,
    color: d.color ?? null,
    sort: d.sort ?? 0,
    archivedAt: d.archivedAt ?? null,
  };
}

export function createMemberRepo() {
  return {
    async list(includeArchived = false): Promise<Member[]> {
      const filter = includeArchived ? {} : { archivedAt: null };
      const docs = await MemberModel.find(filter).sort({ sort: 1, label: 1 }).lean();
      return docs.map(toMember);
    },
    async findByKey(key: string): Promise<Member | null> {
      const d = await MemberModel.findOne({ key }).lean();
      return d ? toMember(d) : null;
    },
    async update(key: string, patch: { label?: string; color?: string }): Promise<Member | null> {
      const d = await MemberModel.findOneAndUpdate({ key }, cleanPatch(patch), {
        new: true,
      }).lean();
      return d ? toMember(d) : null;
    },
  };
}

// ── Medios de pago ──
function toPaymentMethod(d: Lean): PaymentMethodDef {
  return {
    id: String(d._id),
    key: d.key,
    label: d.label,
    emoji: d.emoji ?? null,
    requiresCard: d.requiresCard ?? false,
    sort: d.sort ?? 0,
    archivedAt: d.archivedAt ?? null,
  };
}

export function createPaymentMethodRepo() {
  return {
    async list(includeArchived = false): Promise<PaymentMethodDef[]> {
      const filter = includeArchived ? {} : { archivedAt: null };
      const docs = await PaymentMethodModel.find(filter).sort({ sort: 1, label: 1 }).lean();
      return docs.map(toPaymentMethod);
    },
    async findById(id: string): Promise<PaymentMethodDef | null> {
      const d = await PaymentMethodModel.findById(id).lean();
      return d ? toPaymentMethod(d) : null;
    },
    async create(input: {
      key: string;
      label: string;
      emoji?: string;
      requiresCard?: boolean;
    }): Promise<PaymentMethodDef> {
      const sort = await PaymentMethodModel.countDocuments();
      const d = await PaymentMethodModel.create({ ...cleanPatch(input), sort });
      return toPaymentMethod(d);
    },
    async update(
      id: string,
      patch: { label?: string; emoji?: string; requiresCard?: boolean },
    ): Promise<PaymentMethodDef | null> {
      const d = await PaymentMethodModel.findByIdAndUpdate(id, cleanPatch(patch), {
        new: true,
      }).lean();
      return d ? toPaymentMethod(d) : null;
    },
    async setArchived(id: string, archived: boolean): Promise<PaymentMethodDef | null> {
      const d = await PaymentMethodModel.findByIdAndUpdate(
        id,
        { archivedAt: archived ? now() : null },
        { new: true },
      ).lean();
      return d ? toPaymentMethod(d) : null;
    },
    async remove(id: string): Promise<boolean> {
      const res = await PaymentMethodModel.deleteOne({ _id: id });
      return res.deletedCount === 1;
    },
  };
}

export type CategoryRepo = ReturnType<typeof createCategoryRepo>;
export type SubcategoryRepo = ReturnType<typeof createSubcategoryRepo>;
export type CardRepo = ReturnType<typeof createCardRepo>;
export type MemberRepo = ReturnType<typeof createMemberRepo>;
export type PaymentMethodRepo = ReturnType<typeof createPaymentMethodRepo>;
