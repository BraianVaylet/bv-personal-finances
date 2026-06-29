import type { Expense, ExpenseCreateInput, ExpenseUpdateInput } from '@bv/shared';
import { notFound } from '../lib/errors';
import type { ExpenseFilters, ExpenseRepo } from '../repositories/expenseRepo';
import type { MonthRepo } from '../repositories/monthRepo';

export function createExpenseService(expenses: ExpenseRepo, months: MonthRepo) {
  return {
    list: (yearMonth: string, filters: ExpenseFilters) => expenses.listByMonth(yearMonth, filters),

    async create(
      yearMonth: string,
      input: ExpenseCreateInput,
      createdBy?: string,
    ): Promise<Expense> {
      if (!(await months.exists(yearMonth))) throw notFound('Creá el mes antes de cargar gastos.');
      // yearMonth lo fija la ruta (bucket del mes); date guarda el día exacto.
      return expenses.create({ ...input, yearMonth, createdBy: createdBy ?? null });
    },

    async update(id: string, patch: ExpenseUpdateInput): Promise<Expense> {
      const updated = await expenses.update(id, patch);
      if (!updated) throw notFound('Gasto no encontrado.');
      return updated;
    },

    async remove(id: string): Promise<void> {
      if (!(await expenses.remove(id))) throw notFound('Gasto no encontrado.');
    },
  };
}

export type ExpenseService = ReturnType<typeof createExpenseService>;
