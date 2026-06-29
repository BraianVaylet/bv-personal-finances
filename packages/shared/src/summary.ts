// Cálculo puro del Resumen/Resto (ver docs/FUNCTIONAL.md §7). Sin I/O → testeable.
// Generaliza la planilla a multimoneda:
//   Ingresos ARS = sueldos/otros ARS + ARS obtenidos por venta de dólares
//   Ingresos USD = sueldos/otros USD
//   Gastos   ARS = gastos en ARS
//   Gastos   USD = gastos en USD + dólares vendidos (salida de USD)
//   Resto    = Ingresos − Gastos (por moneda)
import type { Currency } from './constants';
import type { Summary } from './types';

export interface SummaryTotals {
  expenseArs: number;
  expenseUsd: number;
  incomeArs: number;
  incomeUsd: number;
  dollarUsd: number; // USD vendidos (centavos)
  dollarArs: number; // ARS obtenidos (centavos)
  restoManualArs: number;
  restoManualUsd: number;
}

export function summaryFromTotals(t: SummaryTotals): Summary {
  const ingresosArs = t.incomeArs + t.dollarArs;
  const ingresosUsd = t.incomeUsd;
  const gastosArs = t.expenseArs;
  const gastosUsd = t.expenseUsd + t.dollarUsd;
  return {
    ingresos: { ars: ingresosArs, usd: ingresosUsd },
    gastos: { ars: gastosArs, usd: gastosUsd },
    restoAuto: { ars: ingresosArs - gastosArs, usd: ingresosUsd - gastosUsd },
    restoManual: { ars: t.restoManualArs, usd: t.restoManualUsd },
  };
}

export interface SummaryInput {
  expenses: { amount: number; currency: Currency }[];
  incomes: { amountArs: number; amountUsd: number }[];
  dollarSales: { usdAmount: number; arsObtained: number }[];
  restoManualArs: number;
  restoManualUsd: number;
}

/** Variante que reduce arrays a totales y delega en summaryFromTotals. */
export function computeSummary(i: SummaryInput): Summary {
  const totals: SummaryTotals = {
    expenseArs: 0,
    expenseUsd: 0,
    incomeArs: 0,
    incomeUsd: 0,
    dollarUsd: 0,
    dollarArs: 0,
    restoManualArs: i.restoManualArs,
    restoManualUsd: i.restoManualUsd,
  };
  for (const e of i.expenses) {
    if (e.currency === 'USD') totals.expenseUsd += e.amount;
    else totals.expenseArs += e.amount;
  }
  for (const inc of i.incomes) {
    totals.incomeArs += inc.amountArs;
    totals.incomeUsd += inc.amountUsd;
  }
  for (const d of i.dollarSales) {
    totals.dollarUsd += d.usdAmount;
    totals.dollarArs += d.arsObtained;
  }
  return summaryFromTotals(totals);
}
