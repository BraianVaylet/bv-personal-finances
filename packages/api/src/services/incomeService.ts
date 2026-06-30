import type { Income, IncomeCreateInput, IncomeUpdateInput } from '@bv/shared';
import { forbidden, notFound } from '../lib/errors';
import type { IncomeRepo } from '../repositories/incomeRepo';
import type { MonthRepo } from '../repositories/monthRepo';

export function createIncomeService(incomes: IncomeRepo, months: MonthRepo) {
  async function assertOpen(yearMonth: string): Promise<void> {
    const m = await months.findByYearMonth(yearMonth);
    if (m?.status === 'closed') {
      throw forbidden('El mes está cerrado. Reabrilo para editar.');
    }
  }

  return {
    list: (yearMonth: string, type?: 'salary' | 'other') => incomes.listByMonth(yearMonth, type),

    async create(yearMonth: string, input: IncomeCreateInput): Promise<Income> {
      if (!(await months.exists(yearMonth)))
        throw notFound('Creá el mes antes de cargar ingresos.');
      await assertOpen(yearMonth);
      return incomes.create({ yearMonth, ...input, source: 'manual' });
    },

    async update(id: string, patch: IncomeUpdateInput): Promise<Income> {
      const current = await incomes.findById(id);
      if (!current) throw notFound('Ingreso no encontrado.');
      await assertOpen(current.yearMonth);
      const updated = await incomes.update(id, patch);
      if (!updated) throw notFound('Ingreso no encontrado.');
      return updated;
    },

    async remove(id: string): Promise<void> {
      const current = await incomes.findById(id);
      if (!current) throw notFound('Ingreso no encontrado.');
      await assertOpen(current.yearMonth);
      if (!(await incomes.remove(id))) throw notFound('Ingreso no encontrado.');
    },
  };
}

export type IncomeService = ReturnType<typeof createIncomeService>;
