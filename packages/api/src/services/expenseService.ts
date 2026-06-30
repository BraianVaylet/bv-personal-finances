import type { Expense, ExpenseCreateInput, ExpenseUpdateInput } from '@bv/shared';
import { forbidden, notFound } from '../lib/errors';
import type { ExpenseFilters, ExpenseRepo } from '../repositories/expenseRepo';
import type { MonthRepo } from '../repositories/monthRepo';

export function createExpenseService(expenses: ExpenseRepo, months: MonthRepo) {
  async function assertOpen(yearMonth: string): Promise<void> {
    const m = await months.findByYearMonth(yearMonth);
    if (m?.status === 'closed') {
      throw forbidden('El mes está cerrado. Reabrilo para editar.');
    }
  }

  return {
    list: (yearMonth: string, filters: ExpenseFilters) => expenses.listByMonth(yearMonth, filters),

    async create(
      yearMonth: string,
      input: ExpenseCreateInput,
      createdBy?: string,
    ): Promise<Expense> {
      if (!(await months.exists(yearMonth))) throw notFound('Creá el mes antes de cargar gastos.');
      await assertOpen(yearMonth);
      // yearMonth lo fija la ruta (bucket del mes); date guarda el día exacto.
      return expenses.create({ ...input, yearMonth, createdBy: createdBy ?? null });
    },

    async update(id: string, patch: ExpenseUpdateInput): Promise<Expense> {
      const current = await expenses.findById(id);
      if (!current) throw notFound('Gasto no encontrado.');
      await assertOpen(current.yearMonth);
      const updated = await expenses.update(id, patch);
      if (!updated) throw notFound('Gasto no encontrado.');
      return updated;
    },

    async remove(id: string): Promise<void> {
      const current = await expenses.findById(id);
      if (!current) throw notFound('Gasto no encontrado.');
      await assertOpen(current.yearMonth);
      if (!(await expenses.remove(id))) throw notFound('Gasto no encontrado.');
    },
  };
}

export type ExpenseService = ReturnType<typeof createExpenseService>;
