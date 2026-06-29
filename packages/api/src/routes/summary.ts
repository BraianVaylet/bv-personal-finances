import { Hono } from 'hono';
import { requireAuth } from '../middleware/auth';
import { parseYearMonth } from '../middleware/validate';
import type { Services } from '../services';
import type { AppEnv } from '../types';

export function summaryRoutes(services: Services) {
  const r = new Hono<AppEnv>();
  r.use('*', requireAuth(services.sessions));

  r.get('/months/:ym/summary', async (c) => {
    const ym = parseYearMonth(c.req.param('ym'));
    return c.json({ summary: await services.summary.get(ym) });
  });

  return r;
}
