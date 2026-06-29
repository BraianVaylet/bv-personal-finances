import type { Month, MonthUpdateInput } from '@bv/shared';
import { conflict, notFound } from '../lib/errors';
import { now } from '../lib/time';
import type { IncomeRepo } from '../repositories/incomeRepo';
import type { MonthRepo } from '../repositories/monthRepo';
import type { RecurringService } from './recurringService';

export function createMonthService(
  months: MonthRepo,
  incomes: IncomeRepo,
  recurring: RecurringService,
) {
  return {
    list: () => months.list(),

    async get(yearMonth: string): Promise<Month> {
      const month = await months.findByYearMonth(yearMonth);
      if (!month) throw notFound('Mes no encontrado.');
      return month;
    },

    /**
     * Crea un mes. Carryover: si el mes anterior tenía resto manual, materializa
     * un ingreso editable "Sobrante mes anterior" (ver docs/FUNCTIONAL.md §1).
     */
    async create(yearMonth: string, createdBy?: string): Promise<Month> {
      if (await months.exists(yearMonth)) throw conflict('Ese mes ya existe.');
      const month = await months.create({ yearMonth, createdBy });

      const prev = await months.latestBefore(yearMonth);
      if (prev && (prev.restoManualArs !== 0 || prev.restoManualUsd !== 0)) {
        await incomes.create({
          yearMonth,
          type: 'other',
          description: 'Sobrante mes anterior',
          amountArs: prev.restoManualArs,
          amountUsd: prev.restoManualUsd,
          source: 'carryover',
        });
      }
      // Precarga los gastos recurrentes activos (alquiler, servicios, suscripciones…).
      await recurring.applyToMonth(yearMonth);
      return month;
    },

    async update(yearMonth: string, patch: MonthUpdateInput): Promise<Month> {
      const set: Record<string, unknown> = { ...patch };
      // Al cerrar/reabrir, sellar closedAt.
      if (patch.status === 'closed') set.closedAt = now();
      if (patch.status === 'open') set.closedAt = null;

      const updated = await months.update(yearMonth, set);
      if (!updated) throw notFound('Mes no encontrado.');
      return updated;
    },
  };
}

export type MonthService = ReturnType<typeof createMonthService>;
