import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { connectDb, disconnectDb } from '../src/db/connection';
import { Income, Month, ensureIndexes } from '../src/db/models';
import { createExpenseRepo } from '../src/repositories/expenseRepo';
import { createIncomeRepo } from '../src/repositories/incomeRepo';
import { createMonthRepo } from '../src/repositories/monthRepo';
import { createRecurringRepo } from '../src/repositories/recurringRepo';
import { createMonthService } from '../src/services/monthService';
import { createRecurringService } from '../src/services/recurringService';

let mongo: MongoMemoryServer;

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
  await Promise.all([Month.deleteMany({}), Income.deleteMany({})]);
});

function svc() {
  const incomes = createIncomeRepo();
  const recurring = createRecurringService(createRecurringRepo(), createExpenseRepo());
  return { incomes, service: createMonthService(createMonthRepo(), incomes, recurring) };
}

describe('monthService', () => {
  it('crea mes y rechaza duplicado', async () => {
    const { service } = svc();
    await service.create('2026-05');
    await expect(service.create('2026-05')).rejects.toMatchObject({ code: 'CONFLICT' });
    expect(await service.list()).toHaveLength(1);
  });

  it('carryover: materializa "Sobrante mes anterior" desde el resto manual previo', async () => {
    const { service, incomes } = svc();
    await service.create('2026-05');
    await service.update('2026-05', { restoManualArs: 150000, restoManualUsd: 4000 });
    await service.create('2026-06');

    const others = await incomes.listByMonth('2026-06', 'other');
    expect(others).toHaveLength(1);
    expect(others[0]?.description).toBe('Sobrante mes anterior');
    expect(others[0]?.amountArs).toBe(150000);
    expect(others[0]?.amountUsd).toBe(4000);
    expect(others[0]?.source).toBe('carryover');
  });

  it('sin resto previo no genera carryover', async () => {
    const { service, incomes } = svc();
    await service.create('2026-01');
    await service.create('2026-02');
    expect(await incomes.listByMonth('2026-02', 'other')).toHaveLength(0);
  });

  it('cerrar un mes sella closedAt', async () => {
    const { service } = svc();
    await service.create('2026-03');
    const closed = await service.update('2026-03', { status: 'closed' });
    expect(closed.status).toBe('closed');
    expect(closed.closedAt).not.toBeNull();
    const reopened = await service.update('2026-03', { status: 'open' });
    expect(reopened.closedAt).toBeNull();
  });
});
