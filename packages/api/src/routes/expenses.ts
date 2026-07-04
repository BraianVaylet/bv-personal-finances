import { expenseCreateSchema, expenseUpdateSchema } from '@bv/shared';
import { Hono } from 'hono';
import { requireAuth, requireCsrf } from '../middleware/auth';
import { parseBody, parseObjectId, parseYearMonth } from '../middleware/validate';
import type { ExpenseFilters } from '../repositories/expenseRepo';
import type { Services } from '../services';
import type { AppEnv } from '../types';

export function expenseRoutes(services: Services) {
  const r = new Hono<AppEnv>();
  const { expenses } = services;

  r.use('*', requireAuth(services.sessions));

  r.get('/months/:ym/expenses', async (c) => {
    const ym = parseYearMonth(c.req.param('ym'));
    const q = c.req.query();
    const filters: ExpenseFilters = {
      categoryId: q.categoryId,
      subcategoryId: q.subcategoryId,
      cardId: q.cardId,
      paidBy: q.paidBy,
      currency: q.currency,
      paymentMethod: q.paymentMethod,
      tag: q.tag,
      q: q.q,
    };
    return c.json({ expenses: await expenses.list(ym, filters) });
  });

  r.post('/months/:ym/expenses', requireCsrf, async (c) => {
    const ym = parseYearMonth(c.req.param('ym'));
    const input = await parseBody(c, expenseCreateSchema);
    return c.json({ expense: await expenses.create(ym, input, c.get('userId')) }, 201);
  });

  r.patch('/expenses/:id', requireCsrf, async (c) => {
    const id = parseObjectId(c.req.param('id'));
    const patch = await parseBody(c, expenseUpdateSchema);
    return c.json({ expense: await expenses.update(id, patch) });
  });

  r.delete('/expenses/:id', requireCsrf, async (c) => {
    await expenses.remove(parseObjectId(c.req.param('id')));
    return c.body(null, 204);
  });

  return r;
}
