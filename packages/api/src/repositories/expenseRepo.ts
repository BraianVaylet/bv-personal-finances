import type { CardTotal, CategoryTotal, Expense, GroupSelector, TagTotal } from '@bv/shared';
import mongoose, { type PipelineStage } from 'mongoose';
import { Expense as ExpenseModel } from '../db/models';
import { cleanPatch } from '../lib/patch';

// biome-ignore lint/suspicious/noExplicitAny: docs lean de Mongoose
function toExpense(d: any): Expense {
  return {
    id: String(d._id),
    yearMonth: d.yearMonth,
    date: d.date,
    categoryId: String(d.categoryId),
    subcategoryId: d.subcategoryId ? String(d.subcategoryId) : null,
    amount: d.amount,
    currency: d.currency,
    description: d.description ?? null,
    paidBy: d.paidBy,
    paymentMethod: d.paymentMethod,
    cardId: d.cardId ? String(d.cardId) : null,
    tag: d.tag ?? null,
  };
}

export interface ExpenseFilters {
  categoryId?: string;
  subcategoryId?: string;
  cardId?: string;
  paidBy?: string;
  currency?: string;
  paymentMethod?: string;
  tag?: string;
  q?: string;
}

export function createExpenseRepo() {
  return {
    async listByMonth(yearMonth: string, filters: ExpenseFilters = {}): Promise<Expense[]> {
      const q: Record<string, unknown> = { yearMonth };
      if (filters.categoryId) q.categoryId = filters.categoryId;
      if (filters.subcategoryId) q.subcategoryId = filters.subcategoryId;
      if (filters.cardId) q.cardId = filters.cardId;
      if (filters.paidBy) q.paidBy = filters.paidBy;
      if (filters.currency) q.currency = filters.currency;
      if (filters.paymentMethod) q.paymentMethod = filters.paymentMethod;
      if (filters.tag) q.tag = filters.tag;
      if (filters.q) q.description = { $regex: filters.q, $options: 'i' };
      const docs = await ExpenseModel.find(q).sort({ date: -1, _id: -1 }).lean();
      return docs.map(toExpense);
    },

    async findById(id: string): Promise<Expense | null> {
      const d = await ExpenseModel.findById(id).lean();
      return d ? toExpense(d) : null;
    },

    async create(input: Record<string, unknown>): Promise<Expense> {
      const d = await ExpenseModel.create(input);
      return toExpense(d);
    },

    async update(id: string, patch: Record<string, unknown>): Promise<Expense | null> {
      const d = await ExpenseModel.findByIdAndUpdate(id, cleanPatch(patch), { new: true }).lean();
      return d ? toExpense(d) : null;
    },

    async remove(id: string): Promise<boolean> {
      const res = await ExpenseModel.deleteOne({ _id: id });
      return res.deletedCount === 1;
    },

    /** Suma de gastos del mes por moneda (centavos). */
    async sumByCurrency(yearMonth: string): Promise<{ ARS: number; USD: number }> {
      const rows = await ExpenseModel.aggregate([
        { $match: { yearMonth } },
        { $group: { _id: '$currency', total: { $sum: '$amount' } } },
      ]);
      const out = { ARS: 0, USD: 0 };
      for (const r of rows) {
        if (r._id === 'ARS' || r._id === 'USD') out[r._id as 'ARS' | 'USD'] = r.total;
      }
      return out;
    },

    /** Suma del mes separando tarjeta de crédito (cardKeys) del resto, por moneda. */
    async sumByCurrencyAndCard(
      yearMonth: string,
      cardKeys: string[],
    ): Promise<{ nonCardArs: number; nonCardUsd: number; cardArs: number; cardUsd: number }> {
      const rows = await ExpenseModel.aggregate([
        { $match: { yearMonth } },
        {
          $group: {
            _id: '$currency',
            card: { $sum: { $cond: [{ $in: ['$paymentMethod', cardKeys] }, '$amount', 0] } },
            nonCard: { $sum: { $cond: [{ $in: ['$paymentMethod', cardKeys] }, 0, '$amount'] } },
          },
        },
      ]);
      const out = { nonCardArs: 0, nonCardUsd: 0, cardArs: 0, cardUsd: 0 };
      for (const r of rows) {
        if (r._id === 'ARS') {
          out.nonCardArs = r.nonCard;
          out.cardArs = r.card;
        } else if (r._id === 'USD') {
          out.nonCardUsd = r.nonCard;
          out.cardUsd = r.card;
        }
      }
      return out;
    },

    /** Totales por categoría (ARS/USD). */
    async totalsByCategory(yearMonth: string): Promise<CategoryTotal[]> {
      const rows = await ExpenseModel.aggregate([
        { $match: { yearMonth } },
        {
          $group: {
            _id: { categoryId: '$categoryId', currency: '$currency' },
            total: { $sum: '$amount' },
          },
        },
      ]);
      return reshape(rows, (r) => String(r._id.categoryId)).map(([categoryId, t]) => ({
        categoryId,
        ...t,
      }));
    },

    /** Totales por tarjeta (solo gastos con tarjeta). */
    async totalsByCard(yearMonth: string): Promise<CardTotal[]> {
      const rows = await ExpenseModel.aggregate([
        { $match: { yearMonth, cardId: { $ne: null } } },
        {
          $group: {
            _id: { cardId: '$cardId', currency: '$currency' },
            total: { $sum: '$amount' },
          },
        },
      ]);
      return reshape(rows, (r) => String(r._id.cardId)).map(([cardId, t]) => ({ cardId, ...t }));
    },

    /** Totales por tag (Filtros). */
    async totalsByTag(yearMonth: string): Promise<TagTotal[]> {
      const rows = await ExpenseModel.aggregate([
        { $match: { yearMonth, tag: { $ne: null } } },
        { $group: { _id: { tag: '$tag', currency: '$currency' }, total: { $sum: '$amount' } } },
      ]);
      return reshape(rows, (r) => String(r._id.tag)).map(([tag, t]) => ({ tag, ...t }));
    },

    /** Suma de gastos por mes en un rango (ym lexicográfico). */
    async sumByMonthRange(
      from: string,
      to: string,
    ): Promise<Map<string, { ars: number; usd: number }>> {
      const rows = await ExpenseModel.aggregate([
        { $match: { yearMonth: { $gte: from, $lte: to } } },
        {
          $group: {
            _id: { ym: '$yearMonth', currency: '$currency' },
            total: { $sum: '$amount' },
          },
        },
      ]);
      const map = new Map<string, { ars: number; usd: number }>();
      for (const r of rows) {
        const acc = map.get(r._id.ym) ?? { ars: 0, usd: 0 };
        if (r._id.currency === 'USD') acc.usd += r.total;
        else acc.ars += r.total;
        map.set(r._id.ym, acc);
      }
      return map;
    },

    /**
     * Suma de varios grupos en UNA sola aggregation ($facet): un facet por grupo.
     * Evita el N+1 de correr una query por grupo en /months/:ym/groups.
     */
    async sumByGroups(
      yearMonth: string,
      groups: { id: string; selectors: GroupSelector[] }[],
    ): Promise<Map<string, { ars: number; usd: number }>> {
      const totals = new Map<string, { ars: number; usd: number }>();
      const facets: Record<string, PipelineStage.FacetPipelineStage[]> = {};
      for (const g of groups) {
        totals.set(g.id, { ars: 0, usd: 0 });
        const or = selectorsToOr(g.selectors);
        // Clave de facet = id del grupo (hex de ObjectId: siempre nombre válido).
        if (or.length > 0) {
          facets[g.id] = [
            { $match: { $or: or } },
            { $group: { _id: '$currency', total: { $sum: '$amount' } } },
          ];
        }
      }
      if (Object.keys(facets).length === 0) return totals;

      const [row] = await ExpenseModel.aggregate([{ $match: { yearMonth } }, { $facet: facets }]);
      for (const [groupId, rows] of Object.entries((row ?? {}) as Record<string, unknown>)) {
        const acc = totals.get(groupId);
        if (!acc) continue;
        for (const r of rows as { _id: string; total: number }[]) {
          if (r._id === 'ARS') acc.ars = r.total;
          else if (r._id === 'USD') acc.usd = r.total;
        }
      }
      return totals;
    },

    /** Suma de un grupo (selectores → $or) por moneda. */
    async sumByGroup(
      yearMonth: string,
      selectors: GroupSelector[],
    ): Promise<{ ars: number; usd: number }> {
      const or = selectorsToOr(selectors);
      if (or.length === 0) return { ars: 0, usd: 0 };
      const rows = await ExpenseModel.aggregate([
        { $match: { yearMonth, $or: or } },
        { $group: { _id: '$currency', total: { $sum: '$amount' } } },
      ]);
      let ars = 0;
      let usd = 0;
      for (const r of rows) {
        if (r._id === 'ARS') ars = r.total;
        else if (r._id === 'USD') usd = r.total;
      }
      return { ars, usd };
    },
  };
}

/** Agrupa filas {_id:{...,currency}, total} en Map clave → {ars,usd}. */
// biome-ignore lint/suspicious/noExplicitAny: filas de aggregation
function reshape(rows: any[], keyOf: (r: any) => string): [string, { ars: number; usd: number }][] {
  const map = new Map<string, { ars: number; usd: number }>();
  for (const r of rows) {
    const key = keyOf(r);
    const acc = map.get(key) ?? { ars: 0, usd: 0 };
    if (r._id.currency === 'USD') acc.usd += r.total;
    else acc.ars += r.total;
    map.set(key, acc);
  }
  return [...map.entries()];
}

function selectorsToOr(selectors: GroupSelector[]): Record<string, unknown>[] {
  const or: Record<string, unknown>[] = [];
  for (const s of selectors) {
    if (s.type === 'tag') {
      if (s.value) or.push({ tag: s.value });
    } else if (s.refId && mongoose.isValidObjectId(s.refId)) {
      const oid = new mongoose.Types.ObjectId(s.refId);
      or.push(s.type === 'category' ? { categoryId: oid } : { subcategoryId: oid });
    }
  }
  return or;
}

export type ExpenseRepo = ReturnType<typeof createExpenseRepo>;
