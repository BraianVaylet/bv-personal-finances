import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { connectDb, disconnectDb } from '../src/db/connection';
import { DollarSale, Expense, Group, Income, Month, ensureIndexes } from '../src/db/models';
import { createDollarSaleRepo } from '../src/repositories/dollarSaleRepo';
import { createExpenseRepo } from '../src/repositories/expenseRepo';
import { createGroupRepo } from '../src/repositories/groupRepo';
import { createIncomeRepo } from '../src/repositories/incomeRepo';
import { createMonthRepo } from '../src/repositories/monthRepo';
import { createGroupService } from '../src/services/groupService';
import { createReportService } from '../src/services/reportService';

const reportSvc = () =>
  createReportService(
    createExpenseRepo(),
    createGroupRepo(),
    createIncomeRepo(),
    createDollarSaleRepo(),
  );

let mongo: MongoMemoryServer;
const catA = new mongoose.Types.ObjectId().toString();
const catB = new mongoose.Types.ObjectId().toString();
const cardX = new mongoose.Types.ObjectId().toString();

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
    Expense.deleteMany({}),
    Group.deleteMany({}),
    Month.deleteMany({}),
    Income.deleteMany({}),
    DollarSale.deleteMany({}),
  ]);
});

async function seedExpenses() {
  const repo = createExpenseRepo();
  await createMonthRepo().create({ yearMonth: '2026-06' });
  const base = { yearMonth: '2026-06', date: Date.now(), paidBy: 'braian' };
  await repo.create({
    ...base,
    categoryId: catA,
    amount: 1000,
    currency: 'ARS',
    paymentMethod: 'efectivo',
  });
  await repo.create({
    ...base,
    categoryId: catA,
    amount: 50,
    currency: 'USD',
    paymentMethod: 'efectivo',
  });
  await repo.create({
    ...base,
    categoryId: catB,
    amount: 200,
    currency: 'ARS',
    paymentMethod: 'credito',
    cardId: cardX,
  });
  await repo.create({
    ...base,
    categoryId: catB,
    amount: 300,
    currency: 'ARS',
    paymentMethod: 'efectivo',
    tag: 'viaje',
  });
  return repo;
}

describe('reportService', () => {
  it('totales por categoría / tarjeta / tag', async () => {
    await seedExpenses();
    const s = reportSvc();

    const byCat = await s.byCategory('2026-06');
    expect(byCat.find((t) => t.categoryId === catA)).toMatchObject({ ars: 1000, usd: 50 });
    expect(byCat.find((t) => t.categoryId === catB)).toMatchObject({ ars: 500, usd: 0 });

    const byCard = await s.byCard('2026-06');
    expect(byCard).toEqual([{ cardId: cardX, ars: 200, usd: 0 }]);

    const byTag = await s.byTag('2026-06');
    expect(byTag).toEqual([{ tag: 'viaje', ars: 300, usd: 0 }]);
  });

  it('grupo configurable suma por selectores', async () => {
    await seedExpenses();
    const groupRepo = createGroupRepo();
    const s = createReportService(
      createExpenseRepo(),
      groupRepo,
      createIncomeRepo(),
      createDollarSaleRepo(),
    );

    const g = await groupRepo.create({
      name: 'Todo',
      selectors: [
        { type: 'category', refId: catA, value: null },
        { type: 'category', refId: catB, value: null },
      ],
    });
    const total = await s.group('2026-06', g.id);
    expect(total).toMatchObject({ ars: 1500, usd: 50 });

    const tagGroup = await groupRepo.create({
      name: 'Viaje',
      selectors: [{ type: 'tag', refId: null, value: 'viaje' }],
    });
    expect(await s.group('2026-06', tagGroup.id)).toMatchObject({ ars: 300, usd: 0 });
  });
});

describe('trend', () => {
  it('arma la serie por mes combinando ingresos, gastos y venta USD', async () => {
    const expenseRepo = createExpenseRepo();
    const incomeRepo = createIncomeRepo();
    await incomeRepo.create({
      yearMonth: '2026-05',
      type: 'salary',
      amountArs: 100000,
      amountUsd: 0,
    });
    await expenseRepo.create({
      yearMonth: '2026-06',
      date: Date.now(),
      categoryId: catA,
      amount: 30000,
      currency: 'ARS',
      paidBy: 'braian',
      paymentMethod: 'efectivo',
    });

    const trend = await reportSvc().trend('2026-05', '2026-06');
    expect(trend).toHaveLength(2);
    expect(trend[0]).toMatchObject({ yearMonth: '2026-05', ingresosArs: 100000, gastosArs: 0 });
    expect(trend[1]).toMatchObject({ yearMonth: '2026-06', gastosArs: 30000, restoArs: -30000 });
  });
});

describe('groupService CRUD', () => {
  it('crea, edita y borra', async () => {
    const repo = createGroupRepo();
    const svc = createGroupService(repo);
    const g = await svc.create({ name: 'Auto', selectors: [{ type: 'category', refId: catA }] });
    expect(g.name).toBe('Auto');
    const upd = await svc.update(g.id, { name: 'Vehículo' });
    expect(upd.name).toBe('Vehículo');
    await svc.remove(g.id);
    expect(await svc.list()).toHaveLength(0);
  });
});
