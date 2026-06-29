import { incomeCreateSchema, incomeUpdateSchema } from '@bv/shared';
import { Hono } from 'hono';
import { requireAuth, requireCsrf } from '../middleware/auth';
import { parseBody, parseObjectId, parseYearMonth } from '../middleware/validate';
import type { Services } from '../services';
import type { AppEnv } from '../types';

export function incomeRoutes(services: Services) {
  const r = new Hono<AppEnv>();
  const { incomes } = services;

  r.use('*', requireAuth(services.sessions));

  r.get('/months/:ym/incomes', async (c) => {
    const ym = parseYearMonth(c.req.param('ym'));
    const type = c.req.query('type');
    const t = type === 'salary' || type === 'other' ? type : undefined;
    return c.json({ incomes: await incomes.list(ym, t) });
  });

  r.post('/months/:ym/incomes', requireCsrf, async (c) => {
    const ym = parseYearMonth(c.req.param('ym'));
    const input = await parseBody(c, incomeCreateSchema);
    return c.json({ income: await incomes.create(ym, input) }, 201);
  });

  r.patch('/incomes/:id', requireCsrf, async (c) => {
    const id = parseObjectId(c.req.param('id'));
    const patch = await parseBody(c, incomeUpdateSchema);
    return c.json({ income: await incomes.update(id, patch) });
  });

  r.delete('/incomes/:id', requireCsrf, async (c) => {
    await incomes.remove(parseObjectId(c.req.param('id')));
    return c.body(null, 204);
  });

  return r;
}
