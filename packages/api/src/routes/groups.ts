import { groupCreateSchema, groupUpdateSchema } from '@bv/shared';
import { Hono } from 'hono';
import { requireAuth, requireCsrf } from '../middleware/auth';
import { parseBody, parseObjectId } from '../middleware/validate';
import type { Services } from '../services';
import type { AppEnv } from '../types';

export function groupRoutes(services: Services) {
  const r = new Hono<AppEnv>();
  const { groups } = services;

  r.use('*', requireAuth(services.sessions));

  r.get('/groups', async (c) => c.json({ groups: await groups.list() }));

  r.post('/groups', requireCsrf, async (c) => {
    const input = await parseBody(c, groupCreateSchema);
    return c.json({ group: await groups.create(input) }, 201);
  });

  r.patch('/groups/:id', requireCsrf, async (c) => {
    const id = parseObjectId(c.req.param('id'));
    const input = await parseBody(c, groupUpdateSchema);
    return c.json({ group: await groups.update(id, input) });
  });

  r.delete('/groups/:id', requireCsrf, async (c) => {
    await groups.remove(parseObjectId(c.req.param('id')));
    return c.body(null, 204);
  });

  return r;
}
