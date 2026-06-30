// Cálculo puro del Resumen/Resto (ver docs/FUNCTIONAL.md §7). Sin I/O → testeable.
// Generaliza la planilla a multimoneda:
//   Ingresos ARS = sueldos/otros ARS + ARS obtenidos por venta de dólares
//   Ingresos USD = sueldos/otros USD
//   Gastos   ARS = gastos en ARS que NO son con tarjeta de crédito
//   Gastos   USD = gastos en USD (no tarjeta) + dólares vendidos (salida de USD)
//   Tarjeta      = gastos con tarjeta de crédito (se pagan el mes siguiente)
//   Resto        = Ingresos − Gastos (por moneda; la tarjeta no entra acá)
import type { Currency } from './constants';
import type { Summary } from './types';

export interface SummaryTotals {
  expenseArs: number; // gastos NO tarjeta
  expenseUsd: number; // gastos NO tarjeta
  cardArs: number; // gastos con tarjeta de crédito
  cardUsd: number;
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
    tarjeta: { ars: t.cardArs, usd: t.cardUsd },
    restoAuto: { ars: ingresosArs - gastosArs, usd: ingresosUsd - gastosUsd },
    restoManual: { ars: t.restoManualArs, usd: t.restoManualUsd },
  };
}

export interface SummaryInput {
  // isCard: el gasto se pagó con tarjeta de crédito (impacta el mes siguiente).
  expenses: { amount: number; currency: Currency; isCard?: boolean }[];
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
    cardArs: 0,
    cardUsd: 0,
    incomeArs: 0,
    incomeUsd: 0,
    dollarUsd: 0,
    dollarArs: 0,
    restoManualArs: i.restoManualArs,
    restoManualUsd: i.restoManualUsd,
  };
  for (const e of i.expenses) {
    if (e.isCard) {
      if (e.currency === 'USD') totals.cardUsd += e.amount;
      else totals.cardArs += e.amount;
    } else if (e.currency === 'USD') {
      totals.expenseUsd += e.amount;
    } else {
      totals.expenseArs += e.amount;
    }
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
