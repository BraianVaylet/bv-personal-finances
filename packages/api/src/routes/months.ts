import { monthCreateSchema, monthUpdateSchema, yearMonthSchema } from '@bv/shared';
import { Hono } from 'hono';
import { validationError } from '../lib/errors';
import { requireAuth, requireCsrf } from '../middleware/auth';
import { parseBody } from '../middleware/validate';
import type { Services } from '../services';
import type { AppEnv } from '../types';

function parseYearMonth(value: string | undefined): string {
  const parsed = yearMonthSchema.safeParse(value);
  if (!parsed.success) throw validationError('Mes inválido (AAAA-MM).');
  return parsed.data;
}

export function monthRoutes(services: Services) {
  const r = new Hono<AppEnv>();
  const { months } = services;

  r.use('*', requireAuth(services.sessions));

  r.get('/months', async (c) => c.json({ months: await months.list() }));

  r.post('/months', requireCsrf, async (c) => {
    const { yearMonth } = await parseBody(c, monthCreateSchema);
    return c.json({ month: await months.create(yearMonth, c.get('userId')) }, 201);
  });

  r.get('/months/:ym', async (c) => {
    const ym = parseYearMonth(c.req.param('ym'));
    return c.json({ month: await months.get(ym) });
  });

  r.patch('/months/:ym', requireCsrf, async (c) => {
    const ym = parseYearMonth(c.req.param('ym'));
    const patch = await parseBody(c, monthUpdateSchema);
    return c.json({ month: await months.update(ym, patch) });
  });

  return r;
}
