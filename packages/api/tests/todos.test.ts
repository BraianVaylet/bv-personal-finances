import type { Todo } from '@bv/shared';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { connectDb, disconnectDb } from '../src/db/connection';
import { Session, Todo as TodoModel, User, ensureIndexes } from '../src/db/models';
import { createTodoRepo } from '../src/repositories/todoRepo';
import { createTodoService } from '../src/services/todoService';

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
  await Promise.all([TodoModel.deleteMany({}), User.deleteMany({}), Session.deleteMany({})]);
});

const svc = () => createTodoService(createTodoRepo());

describe('todoService', () => {
  it('crea al final de la lista y conserva el orden manual', async () => {
    const service = svc();
    await service.create({ title: 'Pagar la luz' });
    await service.create({ title: 'Cargar gastos del súper' });
    await service.create({ title: 'Cerrar el mes' });

    const list = await service.list();
    expect(list.map((t) => t.title)).toEqual([
      'Pagar la luz',
      'Cargar gastos del súper',
      'Cerrar el mes',
    ]);
    expect(list.map((t) => t.sort)).toEqual([0, 1, 2]);
    expect(list.every((t) => t.done === false && t.doneAt === null)).toBe(true);
    // `createdAt` viaja como epoch ms (el FE lo muestra en la lista).
    expect(list.every((t) => t.createdAt > 0)).toBe(true);
  });

  it('tildar sella doneAt y destildar lo limpia', async () => {
    const service = svc();
    const todo = await service.create({ title: 'Pagar la luz' });

    const done = await service.update(todo.id, { done: true });
    expect(done.done).toBe(true);
    expect(done.doneAt).toBeGreaterThan(0);

    const undone = await service.update(todo.id, { done: false });
    expect(undone.done).toBe(false);
    expect(undone.doneAt).toBeNull();
  });

  it('editar título/notas no toca doneAt', async () => {
    const service = svc();
    const todo = await service.create({ title: 'Pagar la luz', notes: 'vence el 10' });
    const done = await service.update(todo.id, { done: true });

    const edited = await service.update(todo.id, { title: 'Pagar la luz y el gas', notes: null });
    expect(edited.title).toBe('Pagar la luz y el gas');
    expect(edited.notes).toBeNull();
    expect(edited.doneAt).toBe(done.doneAt);
  });

  it('reorder reasigna sort según la posición de los ids', async () => {
    const service = svc();
    const a = await service.create({ title: 'A' });
    const b = await service.create({ title: 'B' });
    const c = await service.create({ title: 'C' });

    const reordered = await service.reorder({ ids: [c.id, a.id, b.id] });
    expect(reordered.map((t) => t.title)).toEqual(['C', 'A', 'B']);
    expect(reordered.map((t) => t.sort)).toEqual([0, 1, 2]);
    // Persistido: una lectura nueva devuelve el mismo orden.
    expect((await service.list()).map((t) => t.title)).toEqual(['C', 'A', 'B']);
  });

  it('reorder rechaza sets incompletos, con sobrantes o repetidos', async () => {
    const service = svc();
    const a = await service.create({ title: 'A' });
    const b = await service.create({ title: 'B' });
    const otro = new mongoose.Types.ObjectId().toString();

    await expect(service.reorder({ ids: [a.id] })).rejects.toMatchObject({ code: 'VALIDATION' });
    await expect(service.reorder({ ids: [a.id, a.id] })).rejects.toMatchObject({
      code: 'VALIDATION',
    });
    await expect(service.reorder({ ids: [a.id, b.id, otro] })).rejects.toMatchObject({
      code: 'VALIDATION',
    });
    // Ninguno de los rechazos tocó el orden original.
    expect((await service.list()).map((t) => t.title)).toEqual(['A', 'B']);
  });

  it('borra y 404 si el id no existe', async () => {
    const service = svc();
    const todo = await service.create({ title: 'Pagar la luz' });
    await service.remove(todo.id);
    expect(await service.list()).toHaveLength(0);

    const otro = new mongoose.Types.ObjectId().toString();
    await expect(service.remove(otro)).rejects.toMatchObject({ code: 'NOT_FOUND' });
    await expect(service.update(otro, { done: true })).rejects.toMatchObject({
      code: 'NOT_FOUND',
    });
  });

  it('borrar el del medio deja huecos en sort pero el orden se mantiene', async () => {
    const service = svc();
    const a = await service.create({ title: 'A' });
    const b = await service.create({ title: 'B' });
    await service.create({ title: 'C' });

    await service.remove(b.id);
    const list = await service.list();
    expect(list.map((t) => t.title)).toEqual(['A', 'C']);
    // Y un reorder posterior vuelve a densificar.
    const reordered = await service.reorder({ ids: [list[1]?.id ?? '', a.id] });
    expect(reordered.map((t) => t.sort)).toEqual([0, 1]);
  });
});

// ── Rutas HTTP: auth, CSRF y contrato del endpoint ──

function cookiesFrom(res: Response): Record<string, string> {
  const jar: Record<string, string> = {};
  for (const sc of res.headers.getSetCookie()) {
    const pair = sc.split(';')[0] ?? '';
    const idx = pair.indexOf('=');
    if (idx > 0) jar[pair.slice(0, idx)] = pair.slice(idx + 1);
  }
  return jar;
}

async function loggedIn() {
  const app = createApp();
  const reg = await app.request('/api/auth/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ alias: 'braian', password: 'password123' }),
  });
  const jar = cookiesFrom(reg);
  const cookie = Object.entries(jar)
    .map(([k, v]) => `${k}=${v}`)
    .join('; ');
  const auth = { cookie, 'x-csrf-token': jar.bv_csrf ?? '' };
  const send = (path: string, method: string, body?: unknown) =>
    app.request(path, {
      method,
      headers: body === undefined ? auth : { ...auth, 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  return { app, cookie, send };
}

describe('rutas /todos', () => {
  it('exige sesión', async () => {
    const app = createApp();
    expect((await app.request('/api/todos')).status).toBe(401);
    expect((await app.request('/api/todos', { method: 'POST' })).status).toBe(401);
  });

  it('exige CSRF en las mutaciones', async () => {
    const { app, cookie } = await loggedIn();
    const res = await app.request('/api/todos', {
      method: 'POST',
      headers: { cookie, 'content-type': 'application/json' },
      body: JSON.stringify({ title: 'Sin CSRF' }),
    });
    expect(res.status).toBe(403);
  });

  it('CRUD + reorder completo', async () => {
    const { send } = await loggedIn();

    const created = await send('/api/todos', 'POST', { title: 'Pagar la luz', notes: 'vence 10' });
    expect(created.status).toBe(201);
    const a = ((await created.json()) as { todo: Todo }).todo;
    expect(a.title).toBe('Pagar la luz');
    expect(a.notes).toBe('vence 10');

    const b = (
      (await (await send('/api/todos', 'POST', { title: 'Cerrar el mes' })).json()) as {
        todo: Todo;
      }
    ).todo;

    const patched = await send(`/api/todos/${a.id}`, 'PATCH', { done: true });
    expect(patched.status).toBe(200);
    expect(((await patched.json()) as { todo: Todo }).todo.done).toBe(true);

    const reordered = await send('/api/todos/reorder', 'POST', { ids: [b.id, a.id] });
    expect(reordered.status).toBe(200);
    expect(((await reordered.json()) as { todos: Todo[] }).todos.map((t) => t.id)).toEqual([
      b.id,
      a.id,
    ]);

    expect((await send(`/api/todos/${a.id}`, 'DELETE')).status).toBe(204);
    const rest = ((await (await send('/api/todos', 'GET')).json()) as { todos: Todo[] }).todos;
    expect(rest.map((t) => t.id)).toEqual([b.id]);
  });

  it('rechaza título vacío con 422', async () => {
    const { send } = await loggedIn();
    const res = await send('/api/todos', 'POST', { title: '   ' });
    expect(res.status).toBe(422);
    const body = (await res.json()) as { error: { code: string } };
    expect(body.error.code).toBe('VALIDATION');
  });
});
