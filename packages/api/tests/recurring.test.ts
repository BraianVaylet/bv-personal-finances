import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { connectDb, disconnectDb } from '../src/db/connection';
import { Expense, Income, Month, RecurringExpense, ensureIndexes } from '../src/db/models';
import { createExpenseRepo } from '../src/repositories/expenseRepo';
import { createIncomeRepo } from '../src/repositories/incomeRepo';
import { createMonthRepo } from '../src/repositories/monthRepo';
import { createRecurringRepo } from '../src/repositories/recurringRepo';
import { createMonthService } from '../src/services/monthService';
import { createRecurringService } from '../src/services/recurringService';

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
    RecurringExpense.deleteMany({}),
    Expense.deleteMany({}),
    Month.deleteMany({}),
    Income.deleteMany({}),
  ]);
});

function build() {
  const expenseRepo = createExpenseRepo();
  const recurringRepo = createRecurringRepo();
  const recurring = createRecurringService(recurringRepo, expenseRepo);
  return { expenseRepo, recurringRepo, recurring };
}

const template = (over: Record<string, unknown> = {}) => ({
  categoryId: oid(),
  amount: 1000,
  currency: 'ARS',
  paidBy: 'braian',
  paymentMethod: 'efectivo',
  active: true,
  ...over,
});

describe('recurringService', () => {
  it('applyToMonth materializa solo los activos', async () => {
    const { recurringRepo, recurring, expenseRepo } = build();
    await recurringRepo.create(template());
    await recurringRepo.create(template({ active: false }));

    const created = await recurring.applyToMonth('2026-06');
    expect(created).toBe(1);
    const expenses = await expenseRepo.listByMonth('2026-06', {});
    expect(expenses).toHaveLength(1);
    expect(expenses[0]?.yearMonth).toBe('2026-06');
  });

  it('crear un mes precarga los recurrentes activos', async () => {
    const { recurringRepo, recurring, expenseRepo } = build();
    await recurringRepo.create(template({ amount: 5000 }));

    const months = createMonthService(createMonthRepo(), createIncomeRepo(), recurring);
    await months.create('2026-07');

    const expenses = await expenseRepo.listByMonth('2026-07', {});
    expect(expenses).toHaveLength(1);
    expect(expenses[0]?.amount).toBe(5000);
  });
});
