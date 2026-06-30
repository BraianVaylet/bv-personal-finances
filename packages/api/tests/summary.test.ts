import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { connectDb, disconnectDb } from '../src/db/connection';
import { DollarSale, Expense, Income, Month, PaymentMethod, ensureIndexes } from '../src/db/models';
import { createPaymentMethodRepo } from '../src/repositories/catalogRepos';
import { createDollarSaleRepo } from '../src/repositories/dollarSaleRepo';
import { createExpenseRepo } from '../src/repositories/expenseRepo';
import { createIncomeRepo } from '../src/repositories/incomeRepo';
import { createMonthRepo } from '../src/repositories/monthRepo';
import { createSummaryService } from '../src/services/summaryService';

let mongo: MongoMemoryServer;
const oid = () => new mongoose.Types.ObjectId().toString();

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDb(mongo.getUri());
  await ensureIndexes();
}, 60_000);

afterAll(async () => {
  await disconnectDb();
  await mongo.stop();
});

beforeEach(async () => {
  await Promise.all([
    Month.deleteMany({}),
    Income.deleteMany({}),
    Expense.deleteMany({}),
    DollarSale.deleteMany({}),
    PaymentMethod.deleteMany({}),
  ]);
});

function build() {
  const monthRepo = createMonthRepo();
  const incomeRepo = createIncomeRepo();
  const expenseRepo = createExpenseRepo();
  const dollarSaleRepo = createDollarSaleRepo();
  const paymentMethodRepo = createPaymentMethodRepo();
  return {
    monthRepo,
    incomeRepo,
    expenseRepo,
    dollarSaleRepo,
    paymentMethodRepo,
    service: createSummaryService(
      expenseRepo,
      incomeRepo,
      dollarSaleRepo,
      monthRepo,
      paymentMethodRepo,
    ),
  };
}

describe('summaryService', () => {
  it('404 si el mes no existe', async () => {
    const { service } = build();
    await expect(service.get('2026-06')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('excluye la tarjeta de crédito del resumen y la reporta aparte', async () => {
    const { monthRepo, incomeRepo, expenseRepo, dollarSaleRepo, paymentMethodRepo, service } =
      build();
    await monthRepo.create({ yearMonth: '2026-06' });
    await monthRepo.update('2026-06', { restoManualArs: 50000, restoManualUsd: 0 });
    await paymentMethodRepo.create({ key: 'efectivo', label: 'Efectivo', requiresCard: false });
    await paymentMethodRepo.create({ key: 'credito', label: 'Crédito', requiresCard: true });

    await incomeRepo.create({
      yearMonth: '2026-06',
      type: 'salary',
      member: 'braian',
      amountArs: 500000,
      amountUsd: 120000,
    });
    await expenseRepo.create({
      yearMonth: '2026-06',
      date: Date.now(),
      categoryId: oid(),
      amount: 300000,
      currency: 'ARS',
      paidBy: 'braian',
      paymentMethod: 'efectivo',
    });
    await expenseRepo.create({
      yearMonth: '2026-06',
      date: Date.now(),
      categoryId: oid(),
      amount: 40000,
      currency: 'USD',
      paidBy: 'braian',
      paymentMethod: 'credito',
      cardId: oid(),
    });
    await dollarSaleRepo.create({
      yearMonth: '2026-06',
      date: Date.now(),
      usdAmount: 10000,
      arsObtained: 1200000,
    });

    const s = await service.get('2026-06');
    expect(s.ingresos).toEqual({ ars: 1700000, usd: 120000 });
    expect(s.gastos).toEqual({ ars: 300000, usd: 10000 });
    expect(s.tarjeta).toEqual({ ars: 0, usd: 40000 });
    expect(s.restoAuto).toEqual({ ars: 1400000, usd: 110000 });
    expect(s.restoManual).toEqual({ ars: 50000, usd: 0 });
  });
});
