import type { DollarSale, DollarSaleCreateInput, DollarSaleUpdateInput } from '@bv/shared';
import { forbidden, notFound } from '../lib/errors';
import type { DollarSaleRepo } from '../repositories/dollarSaleRepo';
import type { MonthRepo } from '../repositories/monthRepo';

export function createDollarSaleService(sales: DollarSaleRepo, months: MonthRepo) {
  async function assertOpen(yearMonth: string): Promise<void> {
    const m = await months.findByYearMonth(yearMonth);
    if (m?.status === 'closed') {
      throw forbidden('El mes está cerrado. Reabrilo para editar.');
    }
  }

  return {
    list: (yearMonth: string) => sales.listByMonth(yearMonth),

    async create(yearMonth: string, input: DollarSaleCreateInput): Promise<DollarSale> {
      if (!(await months.exists(yearMonth))) throw notFound('Creá el mes antes de cargar ventas.');
      await assertOpen(yearMonth);
      return sales.create({ yearMonth, ...input });
    },

    async update(id: string, patch: DollarSaleUpdateInput): Promise<DollarSale> {
      const current = await sales.findById(id);
      if (!current) throw notFound('Venta no encontrada.');
      await assertOpen(current.yearMonth);
      const updated = await sales.update(id, patch);
      if (!updated) throw notFound('Venta no encontrada.');
      return updated;
    },

    async remove(id: string): Promise<void> {
      const current = await sales.findById(id);
      if (!current) throw notFound('Venta no encontrada.');
      await assertOpen(current.yearMonth);
      if (!(await sales.remove(id))) throw notFound('Venta no encontrada.');
    },
  };
}

export type DollarSaleService = ReturnType<typeof createDollarSaleService>;
