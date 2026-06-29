import type { Expense } from '@bv/shared';
import { Expense as ExpenseModel } from '../db/models';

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

function cleanPatch<T extends object>(patch: T): Partial<T> {
  const out: Partial<T> = {};
  for (const [k, v] of Object.entries(patch)) {
    if (v !== undefined) (out as Record<string, unknown>)[k] = v;
  }
  return out;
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
  };
}

export type ExpenseRepo = ReturnType<typeof createExpenseRepo>;
