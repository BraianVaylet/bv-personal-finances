import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { connectDb, disconnectDb } from '../src/db/connection';
import { DollarSale, Income, Month, ensureIndexes } from '../src/db/models';
import { createDollarSaleRepo } from '../src/repositories/dollarSaleRepo';
import { createIncomeRepo } from '../src/repositories/incomeRepo';
import { createMonthRepo } from '../src/repositories/monthRepo';
import { createDollarSaleService } from '../src/services/dollarSaleService';
import { createIncomeService } from '../src/services/incomeService';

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
  await Promise.all([Income.deleteMany({}), DollarSale.deleteMany({}), Month.deleteMany({})]);
});

describe('incomeService', () => {
  function build() {
    const monthRepo = createMonthRepo();
    return { monthRepo, service: createIncomeService(createIncomeRepo(), monthRepo) };
  }

  it('exige mes existente', async () => {
    const { service } = build();
    await expect(
      service.create('2026-06', { type: 'salary', member: 'braian', amountArs: 100, amountUsd: 0 }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('crea sueldo y otro ingreso, edita y borra', async () => {
    const { monthRepo, service } = build();
    await monthRepo.create({ yearMonth: '2026-06' });

    const salary = await service.create('2026-06', {
      type: 'salary',
      member: 'braian',
      amountArs: 500000,
      amountUsd: 120000,
    });
    expect(salary.type).toBe('salary');
    expect(salary.source).toBe('manual');

    await service.create('2026-06', {
      type: 'other',
      description: 'Reintegro',
      amountArs: 20000,
      amountUsd: 0,
    });

    expect(await service.list('2026-06')).toHaveLength(2);
    expect(await service.list('2026-06', 'salary')).toHaveLength(1);

    const updated = await service.update(salary.id, { amountArs: 600000 });
    expect(updated.amountArs).toBe(600000);

    await service.remove(salary.id);
    expect(await service.list('2026-06')).toHaveLength(1);
  });
});

describe('dollarSaleService', () => {
  function build() {
    const monthRepo = createMonthRepo();
    return { monthRepo, service: createDollarSaleService(createDollarSaleRepo(), monthRepo) };
  }

  it('calcula el precio (ARS por USD) y lo recalcula al editar', async () => {
    const { monthRepo, service } = build();
    await monthRepo.create({ yearMonth: '2026-06' });

    const sale = await service.create('2026-06', {
      date: Date.now(),
      usdAmount: 100, // 1.00 USD
      arsObtained: 120000, // 1200.00 ARS
    });
    expect(sale.price).toBe(1200);

    const updated = await service.update(sale.id, { arsObtained: 130000 });
    expect(updated.price).toBe(1300);

    await service.remove(sale.id);
    expect(await service.list('2026-06')).toHaveLength(0);
  });
});
