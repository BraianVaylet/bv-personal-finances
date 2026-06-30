import type { Income } from '@bv/shared';
import { Income as IncomeModel } from '../db/models';

// biome-ignore lint/suspicious/noExplicitAny: docs lean de Mongoose
function toIncome(d: any): Income {
  return {
    id: String(d._id),
    yearMonth: d.yearMonth,
    type: d.type,
    member: d.member ?? null,
    description: d.description ?? null,
    amountArs: d.amountArs ?? 0,
    amountUsd: d.amountUsd ?? 0,
    source: d.source ?? null,
  };
}

export interface CreateIncomeInput {
  yearMonth: string;
  type: 'salary' | 'other';
  member?: string;
  description?: string;
  amountArs?: number;
  amountUsd?: number;
  source?: string;
}

export function createIncomeRepo() {
  return {
    async create(input: CreateIncomeInput): Promise<Income> {
      const d = await IncomeModel.create({
        yearMonth: input.yearMonth,
        type: input.type,
        member: input.member ?? null,
        description: input.description ?? null,
        amountArs: input.amountArs ?? 0,
        amountUsd: input.amountUsd ?? 0,
        source: input.source ?? null,
      });
      return toIncome(d);
    },
    async findById(id: string): Promise<Income | null> {
      const d = await IncomeModel.findById(id).lean();
      return d ? toIncome(d) : null;
    },
    async listByMonth(yearMonth: string, type?: 'salary' | 'other'): Promise<Income[]> {
      const filter: Record<string, unknown> = { yearMonth };
      if (type) filter.type = type;
      const docs = await IncomeModel.find(filter).sort({ createdAt: 1 }).lean();
      return docs.map(toIncome);
    },
    async update(id: string, patch: Record<string, unknown>): Promise<Income | null> {
      const clean: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(patch)) if (v !== undefined) clean[k] = v;
      const d = await IncomeModel.findByIdAndUpdate(id, clean, { new: true }).lean();
      return d ? toIncome(d) : null;
    },
    async remove(id: string): Promise<boolean> {
      const res = await IncomeModel.deleteOne({ _id: id });
      return res.deletedCount === 1;
    },

    /** Suma de ingresos del mes (centavos). */
    async sumByMonth(yearMonth: string): Promise<{ ars: number; usd: number }> {
      const rows = await IncomeModel.aggregate([
        { $match: { yearMonth } },
        { $group: { _id: null, ars: { $sum: '$amountArs' }, usd: { $sum: '$amountUsd' } } },
      ]);
      return { ars: rows[0]?.ars ?? 0, usd: rows[0]?.usd ?? 0 };
    },

    /** Suma de ingresos por mes en un rango. */
    async sumByMonthRange(
      from: string,
      to: string,
    ): Promise<Map<string, { ars: number; usd: number }>> {
      const rows = await IncomeModel.aggregate([
        { $match: { yearMonth: { $gte: from, $lte: to } } },
        { $group: { _id: '$yearMonth', ars: { $sum: '$amountArs' }, usd: { $sum: '$amountUsd' } } },
      ]);
      return new Map(rows.map((r) => [r._id as string, { ars: r.ars, usd: r.usd }]));
    },
  };
}

export type IncomeRepo = ReturnType<typeof createIncomeRepo>;
