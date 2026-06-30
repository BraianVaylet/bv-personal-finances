import { describe, expect, it } from 'vitest';
import { type SummaryInput, computeSummary } from './summary';

const base: SummaryInput = {
  expenses: [],
  incomes: [],
  dollarSales: [],
  restoManualArs: 0,
  restoManualUsd: 0,
};

describe('computeSummary', () => {
  it('suma ingresos y gastos por moneda', () => {
    const s = computeSummary({
      ...base,
      incomes: [{ amountArs: 500000, amountUsd: 120000 }],
      expenses: [
        { amount: 300000, currency: 'ARS' },
        { amount: 40000, currency: 'USD' },
      ],
    });
    expect(s.ingresos).toEqual({ ars: 500000, usd: 120000 });
    expect(s.gastos).toEqual({ ars: 300000, usd: 40000 });
    expect(s.restoAuto).toEqual({ ars: 200000, usd: 80000 });
  });

  it('los gastos con tarjeta van a "tarjeta", no a gastos ni al resto', () => {
    const s = computeSummary({
      ...base,
      incomes: [{ amountArs: 500000, amountUsd: 0 }],
      expenses: [
        { amount: 100000, currency: 'ARS' },
        { amount: 80000, currency: 'ARS', isCard: true },
        { amount: 30000, currency: 'USD', isCard: true },
      ],
    });
    expect(s.gastos).toEqual({ ars: 100000, usd: 0 });
    expect(s.tarjeta).toEqual({ ars: 80000, usd: 30000 });
    expect(s.restoAuto.ars).toBe(400000); // 500000 - 100000 (la tarjeta no resta)
  });

  it('venta de dólares suma a ingresos ARS y a gastos USD', () => {
    const s = computeSummary({
      ...base,
      dollarSales: [{ usdAmount: 10000, arsObtained: 1200000 }],
    });
    expect(s.ingresos.ars).toBe(1200000); // pesos obtenidos = ingreso ARS
    expect(s.gastos.usd).toBe(10000); // dólares vendidos = salida USD
    expect(s.restoAuto.ars).toBe(1200000);
    expect(s.restoAuto.usd).toBe(-10000);
  });

  it('pasa restoManual sin tocarlo', () => {
    const s = computeSummary({ ...base, restoManualArs: 999, restoManualUsd: 5 });
    expect(s.restoManual).toEqual({ ars: 999, usd: 5 });
  });
});
