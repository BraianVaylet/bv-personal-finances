import type { RecurringCreateInput, RecurringExpense, RecurringUpdateInput } from '@bv/shared';
import { notFound } from '../lib/errors';
import type { ExpenseRepo } from '../repositories/expenseRepo';
import type { RecurringRepo } from '../repositories/recurringRepo';

const firstDayEpoch = (yearMonth: string) => new Date(`${yearMonth}-01T12:00:00`).getTime();

export function createRecurringService(recurring: RecurringRepo, expenses: ExpenseRepo) {
  return {
    list: () => recurring.list(),
    create: (input: RecurringCreateInput): Promise<RecurringExpense> => recurring.create(input),
    async update(id: string, patch: RecurringUpdateInput): Promise<RecurringExpense> {
      const updated = await recurring.update(id, patch);
      if (!updated) throw notFound('Recurrente no encontrado.');
      return updated;
    },
    async remove(id: string): Promise<void> {
      if (!(await recurring.remove(id))) throw notFound('Recurrente no encontrado.');
    },

    /** Materializa los recurrentes activos como gastos del mes. Devuelve cuántos creó. */
    async applyToMonth(yearMonth: string): Promise<number> {
      const templates = await recurring.listActive();
      const date = firstDayEpoch(yearMonth);
      for (const t of templates) {
        await expenses.create({
          yearMonth,
          date,
          categoryId: t.categoryId,
          subcategoryId: t.subcategoryId,
          amount: t.amount,
          currency: t.currency,
          description: t.description,
          paidBy: t.paidBy,
          paymentMethod: t.paymentMethod,
          cardId: t.cardId,
          tag: t.tag,
        });
      }
      return templates.length;
    },
  };
}

export type RecurringService = ReturnType<typeof createRecurringService>;
