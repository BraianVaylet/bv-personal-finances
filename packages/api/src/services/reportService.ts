import type { CardTotal, CategoryTotal, GroupTotal, TagTotal, TrendPoint } from '@bv/shared';
import { shiftYearMonth } from '@bv/shared';
import { notFound } from '../lib/errors';
import type { DollarSaleRepo } from '../repositories/dollarSaleRepo';
import type { ExpenseRepo } from '../repositories/expenseRepo';
import type { GroupRepo } from '../repositories/groupRepo';
import type { IncomeRepo } from '../repositories/incomeRepo';

export function createReportService(
  expenses: ExpenseRepo,
  groups: GroupRepo,
  incomes: IncomeRepo,
  dollarSales: DollarSaleRepo,
) {
  return {
    byCategory: (yearMonth: string): Promise<CategoryTotal[]> =>
      expenses.totalsByCategory(yearMonth),
    byCard: (yearMonth: string): Promise<CardTotal[]> => expenses.totalsByCard(yearMonth),
    byTag: (yearMonth: string): Promise<TagTotal[]> => expenses.totalsByTag(yearMonth),

    /** Evalúa todos los grupos configurados para el mes (una sola aggregation). */
    async groups(yearMonth: string): Promise<GroupTotal[]> {
      const defs = await groups.list();
      if (defs.length === 0) return [];
      const totals = await expenses.sumByGroups(yearMonth, defs);
      return defs.map((g) => {
        const t = totals.get(g.id) ?? { ars: 0, usd: 0 };
        return { id: g.id, name: g.name, emoji: g.emoji, ars: t.ars, usd: t.usd };
      });
    },

    async group(yearMonth: string, id: string): Promise<GroupTotal> {
      const g = await groups.findById(id);
      if (!g) throw notFound('Grupo no encontrado.');
      const { ars, usd } = await expenses.sumByGroup(yearMonth, g.selectors);
      return { id: g.id, name: g.name, emoji: g.emoji, ars, usd };
    },

    /** Serie histórica [from..to] (máx 36 meses) para gráficos. */
    async trend(from: string, to: string): Promise<TrendPoint[]> {
      const [exp, inc, dol] = await Promise.all([
        expenses.sumByMonthRange(from, to),
        incomes.sumByMonthRange(from, to),
        dollarSales.sumByMonthRange(from, to),
      ]);
      const points: TrendPoint[] = [];
      let ym = from;
      for (let i = 0; i < 36 && ym <= to; i++) {
        const e = exp.get(ym) ?? { ars: 0, usd: 0 };
        const n = inc.get(ym) ?? { ars: 0, usd: 0 };
        const d = dol.get(ym) ?? { usd: 0, ars: 0 };
        const ingresosArs = n.ars + d.ars;
        const ingresosUsd = n.usd;
        const gastosArs = e.ars;
        const gastosUsd = e.usd + d.usd;
        points.push({
          yearMonth: ym,
          ingresosArs,
          ingresosUsd,
          gastosArs,
          gastosUsd,
          restoArs: ingresosArs - gastosArs,
          restoUsd: ingresosUsd - gastosUsd,
        });
        ym = shiftYearMonth(ym, 1);
      }
      return points;
    },
  };
}

export type ReportService = ReturnType<typeof createReportService>;
