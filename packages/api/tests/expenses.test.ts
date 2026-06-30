import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { connectDb, disconnectDb } from '../src/db/connection';
import { Expense, Month, Session, User, ensureIndexes } from '../src/db/models';
import { createExpenseRepo } from '../src/repositories/expenseRepo';
import { createMonthRepo } from '../src/repositories/monthRepo';
import { createExpenseService } from '../src/services/expenseService';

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
    Expense.deleteMany({}),
    Month.deleteMany({}),
    User.deleteMany({}),
    Session.deleteMany({}),
  ]);
});

describe('expenseService', () => {
  function svc() {
    const monthRepo = createMonthRepo();
    return { monthRepo, service: createExpenseService(createExpenseRepo(), monthRepo) };
  }

  it('exige que el mes exista', async () => {
    const { service } = svc();
    await expect(
      service.create('2026-06', {
        date: Date.now(),
        categoryId: oid(),
        amount: 1000,
        currency: 'ARS',
        paidBy: 'braian',
        paymentMethod: 'efectivo',
      }),
    ).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });

  it('crea, lista con filtros, edita y borra', async () => {
    const { monthRepo, service } = svc();
    await monthRepo.create({ yearMonth: '2026-06' });
    const catId = oid();

    const created = await service.create('2026-06', {
      date: Date.now(),
      categoryId: catId,
      amount: 123456,
      currency: 'ARS',
      paidBy: 'braian',
      paymentMethod: 'efectivo',
    });
    expect(created.amount).toBe(123456);
    expect(created.yearMonth).toBe('2026-06');

    expect(await service.list('2026-06', {})).toHaveLength(1);
    expect(await service.list('2026-06', { currency: 'USD' })).toHaveLength(0);
    expect(await service.list('2026-06', { categoryId: catId })).toHaveLength(1);

    const updated = await service.update(created.id, { amount: 200000 });
    expect(updated.amount).toBe(200000);

    await service.remove(created.id);
    expect(await service.list('2026-06', {})).toHaveLength(0);
  });
});

describe('rutas de gastos (full stack)', () => {
  async function authedApp() {
    const app = createApp();
    const reg = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ alias: 'braian', password: 'password123' }),
    });
    const jar: Record<string, string> = {};
    for (const sc of reg.headers.getSetCookie()) {
      const p = sc.split(';')[0] ?? '';
      const i = p.indexOf('=');
      if (i > 0) jar[p.slice(0, i)] = p.slice(i + 1);
    }
    const cookie = Object.entries(jar)
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
    return { app, cookie, csrf: jar.bv_csrf ?? '' };
  }

  it('crea gasto → 201; lista → 1; mes cerrado bloquea (403)', async () => {
    const { app, cookie, csrf } = await authedApp();
    const headers = { 'content-type': 'application/json', cookie, 'x-csrf-token': csrf };

    await app.request('/api/months', {
      method: 'POST',
      headers,
      body: JSON.stringify({ yearMonth: '2026-06' }),
    });

    const base = {
      date: Date.now(),
      categoryId: oid(),
      amount: 5000,
      currency: 'ARS',
      paidBy: 'braian',
      paymentMethod: 'credito',
      cardId: oid(),
    };

    const ok = await app.request('/api/months/2026-06/expenses', {
      method: 'POST',
      headers,
      body: JSON.stringify(base),
    });
    expect(ok.status).toBe(201);

    const list = await app.request('/api/months/2026-06/expenses', { headers: { cookie } });
    expect(((await list.json()) as { expenses: unknown[] }).expenses).toHaveLength(1);

    // Cerrar el mes → no deja cargar más gastos.
    await app.request('/api/months/2026-06', {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ status: 'closed' }),
    });
    const blocked = await app.request('/api/months/2026-06/expenses', {
      method: 'POST',
      headers,
      body: JSON.stringify(base),
    });
    expect(blocked.status).toBe(403);
  });
});
