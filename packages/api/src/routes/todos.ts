import { todoCreateSchema, todoReorderSchema, todoUpdateSchema } from '@bv/shared';
import { Hono } from 'hono';
import { requireAuth, requireCsrf } from '../middleware/auth';
import { parseBody, parseObjectId } from '../middleware/validate';
import type { Services } from '../services';
import type { AppEnv } from '../types';

export function todoRoutes(services: Services) {
  const r = new Hono<AppEnv>();
  const { todos } = services;

  r.use('*', requireAuth(services.sessions));

  r.get('/todos', async (c) => c.json({ todos: await todos.list() }));

  r.post('/todos', requireCsrf, async (c) => {
    const input = await parseBody(c, todoCreateSchema);
    return c.json({ todo: await todos.create(input) }, 201);
  });

  // Antes de `/todos/:id` para que "reorder" no se lea como un ObjectId.
  r.post('/todos/reorder', requireCsrf, async (c) => {
    const input = await parseBody(c, todoReorderSchema);
    return c.json({ todos: await todos.reorder(input) });
  });

  r.patch('/todos/:id', requireCsrf, async (c) => {
    const id = parseObjectId(c.req.param('id'));
    const input = await parseBody(c, todoUpdateSchema);
    return c.json({ todo: await todos.update(id, input) });
  });

  r.delete('/todos/:id', requireCsrf, async (c) => {
    await todos.remove(parseObjectId(c.req.param('id')));
    return c.body(null, 204);
  });

  return r;
}
