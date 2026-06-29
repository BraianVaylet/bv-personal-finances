import type { CardTotal, CategoryTotal, GroupTotal, TagTotal } from '@bv/shared';
import { notFound } from '../lib/errors';
import type { ExpenseRepo } from '../repositories/expenseRepo';
import type { GroupRepo } from '../repositories/groupRepo';

export function createReportService(expenses: ExpenseRepo, groups: GroupRepo) {
  return {
    byCategory: (yearMonth: string): Promise<CategoryTotal[]> =>
      expenses.totalsByCategory(yearMonth),
    byCard: (yearMonth: string): Promise<CardTotal[]> => expenses.totalsByCard(yearMonth),
    byTag: (yearMonth: string): Promise<TagTotal[]> => expenses.totalsByTag(yearMonth),

    /** Evalúa todos los grupos configurados para el mes. */
    async groups(yearMonth: string): Promise<GroupTotal[]> {
      const defs = await groups.list();
      return Promise.all(
        defs.map(async (g) => {
          const { ars, usd } = await expenses.sumByGroup(yearMonth, g.selectors);
          return { id: g.id, name: g.name, emoji: g.emoji, ars, usd };
        }),
      );
    },

    async group(yearMonth: string, id: string): Promise<GroupTotal> {
      const g = await groups.findById(id);
      if (!g) throw notFound('Grupo no encontrado.');
      const { ars, usd } = await expenses.sumByGroup(yearMonth, g.selectors);
      return { id: g.id, name: g.name, emoji: g.emoji, ars, usd };
    },
  };
}

export type ReportService = ReturnType<typeof createReportService>;
