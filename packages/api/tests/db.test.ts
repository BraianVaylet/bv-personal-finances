import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { connectDb, disconnectDb } from '../src/db/connection';

let mongo: MongoMemoryServer;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await connectDb(mongo.getUri());
}, 60_000);

afterAll(async () => {
  await disconnectDb();
  await mongo.stop();
});

describe('health con MongoDB conectado', () => {
  it('reporta ok:true y db:connected', async () => {
    const app = createApp();
    const res = await app.request('/api/health');
    const body = (await res.json()) as { ok: boolean; db: string };
    expect(body.ok).toBe(true);
    expect(body.db).toBe('connected');
  });
});
