import { type Summary, summaryFromTotals } from '@bv/shared';
import { notFound } from '../lib/errors';
import type { DollarSaleRepo } from '../repositories/dollarSaleRepo';
import type { ExpenseRepo } from '../repositories/expenseRepo';
import type { IncomeRepo } from '../repositories/incomeRepo';
import type { MonthRepo } from '../repositories/monthRepo';

export function createSummaryService(
  expenses: ExpenseRepo,
  incomes: IncomeRepo,
  dollarSales: DollarSaleRepo,
  months: MonthRepo,
) {
  return {
    async get(yearMonth: string): Promise<Summary> {
      const month = await months.findByYearMonth(yearMonth);
      if (!month) throw notFound('Mes no encontrado.');
      const [exp, inc, dol] = await Promise.all([
        expenses.sumByCurrency(yearMonth),
        incomes.sumByMonth(yearMonth),
        dollarSales.sumByMonth(yearMonth),
      ]);
      return summaryFromTotals({
        expenseArs: exp.ARS,
        expenseUsd: exp.USD,
        incomeArs: inc.ars,
        incomeUsd: inc.usd,
        dollarUsd: dol.usd,
        dollarArs: dol.ars,
        restoManualArs: month.restoManualArs,
        restoManualUsd: month.restoManualUsd,
      });
    },
  };
}

export type SummaryService = ReturnType<typeof createSummaryService>;
