import type { RecurringExpense } from '@bv/shared';
import { RecurringExpense as RecurringModel } from '../db/models';

// biome-ignore lint/suspicious/noExplicitAny: docs lean de Mongoose
function toRecurring(d: any): RecurringExpense {
  return {
    id: String(d._id),
    categoryId: String(d.categoryId),
    subcategoryId: d.subcategoryId ? String(d.subcategoryId) : null,
    amount: d.amount,
    currency: d.currency,
    description: d.description ?? null,
    paidBy: d.paidBy,
    paymentMethod: d.paymentMethod,
    cardId: d.cardId ? String(d.cardId) : null,
    tag: d.tag ?? null,
    active: d.active ?? true,
  };
}

export function createRecurringRepo() {
  return {
    async list(): Promise<RecurringExpense[]> {
      const docs = await RecurringModel.find().sort({ createdAt: 1 }).lean();
      return docs.map(toRecurring);
    },
    async listActive(): Promise<RecurringExpense[]> {
      const docs = await RecurringModel.find({ active: true }).lean();
      return docs.map(toRecurring);
    },
    async create(input: Record<string, unknown>): Promise<RecurringExpense> {
      const d = await RecurringModel.create(input);
      return toRecurring(d);
    },
    async update(id: string, patch: Record<string, unknown>): Promise<RecurringExpense | null> {
      const clean: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(patch)) if (v !== undefined) clean[k] = v;
      const d = await RecurringModel.findByIdAndUpdate(id, clean, { new: true }).lean();
      return d ? toRecurring(d) : null;
    },
    async remove(id: string): Promise<boolean> {
      const res = await RecurringModel.deleteOne({ _id: id });
      return res.deletedCount === 1;
    },
  };
}

export type RecurringRepo = ReturnType<typeof createRecurringRepo>;
