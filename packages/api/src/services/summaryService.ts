import { type Summary, summaryFromTotals } from '@bv/shared';
import { notFound } from '../lib/errors';
import type { PaymentMethodRepo } from '../repositories/catalogRepos';
import type { DollarSaleRepo } from '../repositories/dollarSaleRepo';
import type { ExpenseRepo } from '../repositories/expenseRepo';
import type { IncomeRepo } from '../repositories/incomeRepo';
import type { MonthRepo } from '../repositories/monthRepo';

export function createSummaryService(
  expenses: ExpenseRepo,
  incomes: IncomeRepo,
  dollarSales: DollarSaleRepo,
  months: MonthRepo,
  paymentMethods: PaymentMethodRepo,
) {
  return {
    async get(yearMonth: string): Promise<Summary> {
      const month = await months.findByYearMonth(yearMonth);
      if (!month) throw notFound('Mes no encontrado.');

      // Medios de pago que son tarjeta de crédito (se pagan el mes siguiente).
      const cardKeys = (await paymentMethods.list(true))
        .filter((m) => m.requiresCard)
        .map((m) => m.key);

      const [split, inc, dol] = await Promise.all([
        expenses.sumByCurrencyAndCard(yearMonth, cardKeys),
        incomes.sumByMonth(yearMonth),
        dollarSales.sumByMonth(yearMonth),
      ]);
      return summaryFromTotals({
        expenseArs: split.nonCardArs,
        expenseUsd: split.nonCardUsd,
        cardArs: split.cardArs,
        cardUsd: split.cardUsd,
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
