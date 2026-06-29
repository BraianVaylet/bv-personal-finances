import { recurringCreateSchema, recurringUpdateSchema } from '@bv/shared';
import { Hono } from 'hono';
import { notFound } from '../lib/errors';
import { requireAuth, requireCsrf } from '../middleware/auth';
import { parseBody, parseObjectId, parseYearMonth } from '../middleware/validate';
import type { Services } from '../services';
import type { AppEnv } from '../types';

export function recurringRoutes(services: Services) {
  const r = new Hono<AppEnv>();
  const { recurring, months } = services;

  r.use('*', requireAuth(services.sessions));

  r.get('/recurring', async (c) => c.json({ recurring: await recurring.list() }));

  r.post('/recurring', requireCsrf, async (c) => {
    const input = await parseBody(c, recurringCreateSchema);
    return c.json({ recurring: await recurring.create(input) }, 201);
  });

  r.patch('/recurring/:id', requireCsrf, async (c) => {
    const id = parseObjectId(c.req.param('id'));
    const input = await parseBody(c, recurringUpdateSchema);
    return c.json({ recurring: await recurring.update(id, input) });
  });

  r.delete('/recurring/:id', requireCsrf, async (c) => {
    await recurring.remove(parseObjectId(c.req.param('id')));
    return c.body(null, 204);
  });

  // Re-aplica los recurrentes a un mes existente (manual).
  r.post('/months/:ym/apply-recurring', requireCsrf, async (c) => {
    const ym = parseYearMonth(c.req.param('ym'));
    const month = await months.get(ym).catch(() => null);
    if (!month) throw notFound('Mes no encontrado.');
    const created = await recurring.applyToMonth(ym);
    return c.json({ created });
  });

  return r;
}
