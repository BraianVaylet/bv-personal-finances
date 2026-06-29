import type { DollarSale, DollarSaleCreateInput, DollarSaleUpdateInput } from '@bv/shared';
import { notFound } from '../lib/errors';
import type { DollarSaleRepo } from '../repositories/dollarSaleRepo';
import type { MonthRepo } from '../repositories/monthRepo';

export function createDollarSaleService(sales: DollarSaleRepo, months: MonthRepo) {
  return {
    list: (yearMonth: string) => sales.listByMonth(yearMonth),

    async create(yearMonth: string, input: DollarSaleCreateInput): Promise<DollarSale> {
      if (!(await months.exists(yearMonth))) throw notFound('Creá el mes antes de cargar ventas.');
      return sales.create({ yearMonth, ...input });
    },

    async update(id: string, patch: DollarSaleUpdateInput): Promise<DollarSale> {
      const updated = await sales.update(id, patch);
      if (!updated) throw notFound('Venta no encontrada.');
      return updated;
    },

    async remove(id: string): Promise<void> {
      if (!(await sales.remove(id))) throw notFound('Venta no encontrada.');
    },
  };
}

export type DollarSaleService = ReturnType<typeof createDollarSaleService>;
