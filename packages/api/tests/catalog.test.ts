import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { connectDb, disconnectDb } from '../src/db/connection';
import {
  Card,
  Category,
  Member,
  Session,
  Subcategory,
  User,
  ensureIndexes,
} from '../src/db/models';
import { seedCatalog } from '../src/db/seedData';
import {
  createCardRepo,
  createCategoryRepo,
  createMemberRepo,
  createPaymentMethodRepo,
  createSubcategoryRepo,
} from '../src/repositories/catalogRepos';
import { createUsageRepo } from '../src/repositories/usageRepo';
import { createCatalogService } from '../src/services/catalogService';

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
  await Promise.all([
    Category.deleteMany({}),
    Subcategory.deleteMany({}),
    Card.deleteMany({}),
    Member.deleteMany({}),
    User.deleteMany({}),
    Session.deleteMany({}),
    mongoose.connection.collection('expenses').deleteMany({}),
  ]);
});

function svc() {
  return createCatalogService({
    categories: createCategoryRepo(),
    subcategories: createSubcategoryRepo(),
    cards: createCardRepo(),
    members: createMemberRepo(),
    paymentMethods: createPaymentMethodRepo(),
    usage: createUsageRepo(),
  });
}

describe('seedCatalog', () => {
  it('es idempotente', async () => {
    const a = await seedCatalog();
    const b = await seedCatalog();
    expect(a).toEqual(b);
    expect(a.categories).toBeGreaterThan(30);
    expect(a.members).toBe(2);
  });
});

describe('categorías CRUD + reglas de borrado', () => {
  it('crea, edita, archiva y borra cuando no está en uso', async () => {
    const s = svc();
    const created = await s.categories.create({ label: 'Mascotas', emoji: '🐾' });
    expect(created.label).toBe('Mascotas');

    const updated = await s.categories.update(created.id, { label: 'Mascotas y vet' });
    expect(updated.label).toBe('Mascotas y vet');

    const archived = await s.categories.setArchived(created.id, true);
    expect(archived.archivedAt).not.toBeNull();
    expect(await s.categories.list(false)).toHaveLength(0);
    expect(await s.categories.list(true)).toHaveLength(1);

    await expect(s.categories.remove(created.id)).resolves.toBeUndefined();
  });

  it('no borra una categoría con subcategorías (409)', async () => {
    const s = svc();
    const cat = await s.categories.create({ label: 'Auto' });
    await s.subcategories.create({ categoryId: cat.id, label: 'Seguro' });
    await expect(s.categories.remove(cat.id)).rejects.toMatchObject({ code: 'CONFLICT' });
  });

  it('no borra una categoría usada en gastos (409)', async () => {
    const s = svc();
    const cat = await s.categories.create({ label: 'Comida' });
    await mongoose.connection.collection('expenses').insertOne({
      categoryId: new mongoose.Types.ObjectId(cat.id),
      amount: 1000,
      currency: 'ARS',
    });
    await expect(s.categories.remove(cat.id)).rejects.toMatchObject({ code: 'CONFLICT' });
  });
});

describe('rutas de catálogo (auth)', () => {
  it('GET /api/catalog requiere sesión y devuelve arrays', async () => {
    const app = createApp();
    await seedCatalog();

    const anon = await app.request('/api/catalog');
    expect(anon.status).toBe(401);

    const reg = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ alias: 'braian', password: 'password123' }),
    });
    const cookie = reg.headers
      .getSetCookie()
      .map((sc) => sc.split(';')[0])
      .join('; ');

    const res = await app.request('/api/catalog', { headers: { cookie } });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { categories: unknown[]; members: unknown[] };
    expect(Array.isArray(body.categories)).toBe(true);
    expect(body.members.length).toBe(2);
  });
});
