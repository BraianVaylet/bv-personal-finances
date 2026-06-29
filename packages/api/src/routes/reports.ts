import { Hono } from 'hono';
import { requireAuth } from '../middleware/auth';
import { parseObjectId, parseYearMonth } from '../middleware/validate';
import type { Services } from '../services';
import type { AppEnv } from '../types';

export function reportRoutes(services: Services) {
  const r = new Hono<AppEnv>();
  const { reports } = services;

  r.use('*', requireAuth(services.sessions));

  r.get('/months/:ym/by-category', async (c) =>
    c.json({ totals: await reports.byCategory(parseYearMonth(c.req.param('ym'))) }),
  );
  r.get('/months/:ym/by-card', async (c) =>
    c.json({ totals: await reports.byCard(parseYearMonth(c.req.param('ym'))) }),
  );
  r.get('/months/:ym/by-tag', async (c) =>
    c.json({ totals: await reports.byTag(parseYearMonth(c.req.param('ym'))) }),
  );
  r.get('/months/:ym/groups', async (c) =>
    c.json({ groups: await reports.groups(parseYearMonth(c.req.param('ym'))) }),
  );
  r.get('/months/:ym/groups/:id', async (c) => {
    const ym = parseYearMonth(c.req.param('ym'));
    const id = parseObjectId(c.req.param('id'));
    return c.json({ group: await reports.group(ym, id) });
  });

  return r;
}
