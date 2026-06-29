import { MongoMemoryServer } from 'mongodb-memory-server';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { connectDb, disconnectDb } from '../src/db/connection';
import { Session, User, ensureIndexes } from '../src/db/models';
import { createSessionRepo } from '../src/repositories/sessionRepo';
import { createUserRepo } from '../src/repositories/userRepo';
import { createAuthService } from '../src/services/authService';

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
  await Promise.all([User.deleteMany({}), Session.deleteMany({})]);
});

// ── Helpers de cookies para el flujo HTTP ──
function cookiesFrom(res: Response): Record<string, string> {
  const jar: Record<string, string> = {};
  for (const sc of res.headers.getSetCookie()) {
    const pair = sc.split(';')[0] ?? '';
    const idx = pair.indexOf('=');
    if (idx > 0) jar[pair.slice(0, idx)] = pair.slice(idx + 1);
  }
  return jar;
}
const cookieHeader = (jar: Record<string, string>) =>
  Object.entries(jar)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');

const json = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

describe('flujo de auth (HTTP, dev sin tokens)', () => {
  it('register → me → logout → me(401) → login → login fallido', async () => {
    const app = createApp();

    const reg = await app.request(
      '/api/auth/register',
      json({ alias: 'braian', password: 'password123' }),
    );
    expect(reg.status).toBe(201);
    const jar = cookiesFrom(reg);
    expect(jar.bv_session).toBeTruthy();
    expect(jar.bv_csrf).toBeTruthy();

    const me = await app.request('/api/auth/me', { headers: { cookie: cookieHeader(jar) } });
    expect(me.status).toBe(200);
    expect(((await me.json()) as { user: { alias: string } }).user.alias).toBe('braian');

    const logout = await app.request('/api/auth/logout', {
      method: 'POST',
      headers: { cookie: cookieHeader(jar), 'x-csrf-token': jar.bv_csrf ?? '' },
    });
    expect(logout.status).toBe(204);

    const meAfter = await app.request('/api/auth/me', { headers: { cookie: cookieHeader(jar) } });
    expect(meAfter.status).toBe(401);

    const login = await app.request(
      '/api/auth/login',
      json({ alias: 'braian', password: 'password123' }),
    );
    expect(login.status).toBe(200);

    const bad = await app.request(
      '/api/auth/login',
      json({ alias: 'braian', password: 'wrongpass1' }),
    );
    expect(bad.status).toBe(401);
  });

  it('logout sin token CSRF → 403', async () => {
    const app = createApp();
    const reg = await app.request(
      '/api/auth/register',
      json({ alias: 'mica', password: 'password123' }),
    );
    const jar = cookiesFrom(reg);
    const res = await app.request('/api/auth/logout', {
      method: 'POST',
      headers: { cookie: cookieHeader(jar) }, // sin x-csrf-token
    });
    expect(res.status).toBe(403);
  });

  it('alias duplicado → 409', async () => {
    const app = createApp();
    await app.request('/api/auth/register', json({ alias: 'braian', password: 'password123' }));
    const dup = await app.request(
      '/api/auth/register',
      json({ alias: 'braian', password: 'password123' }),
    );
    expect(dup.status).toBe(409);
  });
});

describe('token de registro (servicio con tokens configurados)', () => {
  function service() {
    return createAuthService(createUserRepo(), createSessionRepo(), {
      registerTokens: ['secret-xyz'],
      maxUsers: 5,
      isProd: false,
      loginMaxAttempts: 8,
      loginLockMinutes: 15,
    });
  }

  it('rechaza sin token, acepta con token válido, rechaza token ya usado', async () => {
    const auth = service();
    await expect(auth.register({ alias: 'tok1', password: 'password123' })).rejects.toMatchObject({
      code: 'INVALID_TOKEN',
    });
    await expect(
      auth.register({ alias: 'tok1', password: 'password123', registerToken: 'secret-xyz' }),
    ).resolves.toHaveProperty('user.alias', 'tok1');
    await expect(
      auth.register({ alias: 'tok2', password: 'password123', registerToken: 'secret-xyz' }),
    ).rejects.toMatchObject({ code: 'INVALID_TOKEN' });
  });
});
