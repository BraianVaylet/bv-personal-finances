import { dollarSaleCreateSchema, dollarSaleUpdateSchema } from '@bv/shared';
import { Hono } from 'hono';
import { requireAuth, requireCsrf } from '../middleware/auth';
import { parseBody, parseObjectId, parseYearMonth } from '../middleware/validate';
import type { Services } from '../services';
import type { AppEnv } from '../types';

export function dollarSaleRoutes(services: Services) {
  const r = new Hono<AppEnv>();
  const { dollarSales } = services;

  r.use('*', requireAuth(services.sessions));

  r.get('/months/:ym/dollar-sales', async (c) => {
    const ym = parseYearMonth(c.req.param('ym'));
    return c.json({ dollarSales: await dollarSales.list(ym) });
  });

  r.post('/months/:ym/dollar-sales', requireCsrf, async (c) => {
    const ym = parseYearMonth(c.req.param('ym'));
    const input = await parseBody(c, dollarSaleCreateSchema);
    return c.json({ dollarSale: await dollarSales.create(ym, input) }, 201);
  });

  r.patch('/dollar-sales/:id', requireCsrf, async (c) => {
    const id = parseObjectId(c.req.param('id'));
    const patch = await parseBody(c, dollarSaleUpdateSchema);
    return c.json({ dollarSale: await dollarSales.update(id, patch) });
  });

  r.delete('/dollar-sales/:id', requireCsrf, async (c) => {
    await dollarSales.remove(parseObjectId(c.req.param('id')));
    return c.body(null, 204);
  });

  return r;
}
