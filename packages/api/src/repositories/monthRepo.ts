import type { Month } from '@bv/shared';
import { Month as MonthModel } from '../db/models';

// biome-ignore lint/suspicious/noExplicitAny: docs lean de Mongoose
function toMonth(d: any): Month {
  return {
    yearMonth: d.yearMonth,
    status: d.status,
    restoManualArs: d.restoManualArs ?? 0,
    restoManualUsd: d.restoManualUsd ?? 0,
    note: d.note ?? null,
    closedAt: d.closedAt ?? null,
    createdAt: d.createdAt ? new Date(d.createdAt).getTime() : 0,
  };
}

export function createMonthRepo() {
  return {
    async list(): Promise<Month[]> {
      const docs = await MonthModel.find().sort({ yearMonth: -1 }).lean();
      return docs.map(toMonth);
    },
    async findByYearMonth(yearMonth: string): Promise<Month | null> {
      const d = await MonthModel.findOne({ yearMonth }).lean();
      return d ? toMonth(d) : null;
    },
    /** Mes existente más reciente anterior a `yearMonth` (para carryover). */
    async latestBefore(yearMonth: string): Promise<Month | null> {
      const d = await MonthModel.findOne({ yearMonth: { $lt: yearMonth } })
        .sort({ yearMonth: -1 })
        .lean();
      return d ? toMonth(d) : null;
    },
    async create(input: { yearMonth: string; createdBy?: string }): Promise<Month> {
      const d = await MonthModel.create({
        yearMonth: input.yearMonth,
        createdBy: input.createdBy ?? null,
      });
      return toMonth(d);
    },
    async update(yearMonth: string, patch: Record<string, unknown>): Promise<Month | null> {
      const d = await MonthModel.findOneAndUpdate({ yearMonth }, patch, { new: true }).lean();
      return d ? toMonth(d) : null;
    },
    async exists(yearMonth: string): Promise<boolean> {
      return (await MonthModel.exists({ yearMonth })) !== null;
    },
  };
}

export type MonthRepo = ReturnType<typeof createMonthRepo>;
