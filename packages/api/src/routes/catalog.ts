import {
  archiveSchema,
  cardCreateSchema,
  cardUpdateSchema,
  categoryCreateSchema,
  categoryUpdateSchema,
  memberUpdateSchema,
  paymentMethodCreateSchema,
  paymentMethodUpdateSchema,
  subcategoryCreateSchema,
  subcategoryUpdateSchema,
} from '@bv/shared';
import { Hono } from 'hono';
import { requireAuth, requireCsrf } from '../middleware/auth';
import { parseBody, parseObjectId } from '../middleware/validate';
import type { Services } from '../services';
import type { AppEnv } from '../types';

const truthy = (v: string | undefined) => v === 'true' || v === '1';

export function catalogRoutes(services: Services) {
  const r = new Hono<AppEnv>();
  const { catalog } = services;

  // Todas las rutas exigen sesión; las mutaciones, CSRF.
  r.use('*', requireAuth(services.sessions));

  // Catálogo agregado para hidratar formularios de una.
  r.get('/catalog', async (c) => c.json(await catalog.getCatalog()));

  // ── Categorías ──
  r.get('/categories', async (c) =>
    c.json({ categories: await catalog.categories.list(truthy(c.req.query('includeArchived'))) }),
  );
  r.post('/categories', requireCsrf, async (c) => {
    const input = await parseBody(c, categoryCreateSchema);
    return c.json({ category: await catalog.categories.create(input) }, 201);
  });
  r.patch('/categories/:id', requireCsrf, async (c) => {
    const id = parseObjectId(c.req.param('id'));
    const input = await parseBody(c, categoryUpdateSchema);
    return c.json({ category: await catalog.categories.update(id, input) });
  });
  r.post('/categories/:id/archive', requireCsrf, async (c) => {
    const id = parseObjectId(c.req.param('id'));
    const { archived } = await parseBody(c, archiveSchema);
    return c.json({ category: await catalog.categories.setArchived(id, archived) });
  });
  r.delete('/categories/:id', requireCsrf, async (c) => {
    await catalog.categories.remove(parseObjectId(c.req.param('id')));
    return c.body(null, 204);
  });

  // ── Subcategorías ──
  r.get('/subcategories', async (c) =>
    c.json({
      subcategories: await catalog.subcategories.list({
        categoryId: c.req.query('categoryId'),
        includeArchived: truthy(c.req.query('includeArchived')),
      }),
    }),
  );
  r.post('/subcategories', requireCsrf, async (c) => {
    const input = await parseBody(c, subcategoryCreateSchema);
    return c.json({ subcategory: await catalog.subcategories.create(input) }, 201);
  });
  r.patch('/subcategories/:id', requireCsrf, async (c) => {
    const id = parseObjectId(c.req.param('id'));
    const input = await parseBody(c, subcategoryUpdateSchema);
    return c.json({ subcategory: await catalog.subcategories.update(id, input) });
  });
  r.post('/subcategories/:id/archive', requireCsrf, async (c) => {
    const id = parseObjectId(c.req.param('id'));
    const { archived } = await parseBody(c, archiveSchema);
    return c.json({ subcategory: await catalog.subcategories.setArchived(id, archived) });
  });
  r.delete('/subcategories/:id', requireCsrf, async (c) => {
    await catalog.subcategories.remove(parseObjectId(c.req.param('id')));
    return c.body(null, 204);
  });

  // ── Tarjetas ──
  r.get('/cards', async (c) =>
    c.json({ cards: await catalog.cards.list(truthy(c.req.query('includeArchived'))) }),
  );
  r.post('/cards', requireCsrf, async (c) => {
    const input = await parseBody(c, cardCreateSchema);
    return c.json({ card: await catalog.cards.create(input) }, 201);
  });
  r.patch('/cards/:id', requireCsrf, async (c) => {
    const id = parseObjectId(c.req.param('id'));
    const input = await parseBody(c, cardUpdateSchema);
    return c.json({ card: await catalog.cards.update(id, input) });
  });
  r.post('/cards/:id/archive', requireCsrf, async (c) => {
    const id = parseObjectId(c.req.param('id'));
    const { archived } = await parseBody(c, archiveSchema);
    return c.json({ card: await catalog.cards.setArchived(id, archived) });
  });
  r.delete('/cards/:id', requireCsrf, async (c) => {
    await catalog.cards.remove(parseObjectId(c.req.param('id')));
    return c.body(null, 204);
  });

  // ── Miembros (solo lista + edición) ──
  r.get('/members', async (c) => c.json({ members: await catalog.members.list(false) }));
  r.patch('/members/:key', requireCsrf, async (c) => {
    const input = await parseBody(c, memberUpdateSchema);
    return c.json({ member: await catalog.members.update(c.req.param('key'), input) });
  });

  // ── Medios de pago ──
  r.get('/payment-methods', async (c) =>
    c.json({
      paymentMethods: await catalog.paymentMethods.list(truthy(c.req.query('includeArchived'))),
    }),
  );
  r.post('/payment-methods', requireCsrf, async (c) => {
    const input = await parseBody(c, paymentMethodCreateSchema);
    return c.json({ paymentMethod: await catalog.paymentMethods.create(input) }, 201);
  });
  r.patch('/payment-methods/:id', requireCsrf, async (c) => {
    const id = parseObjectId(c.req.param('id'));
    const input = await parseBody(c, paymentMethodUpdateSchema);
    return c.json({ paymentMethod: await catalog.paymentMethods.update(id, input) });
  });
  r.post('/payment-methods/:id/archive', requireCsrf, async (c) => {
    const id = parseObjectId(c.req.param('id'));
    const { archived } = await parseBody(c, archiveSchema);
    return c.json({ paymentMethod: await catalog.paymentMethods.setArchived(id, archived) });
  });
  r.delete('/payment-methods/:id', requireCsrf, async (c) => {
    await catalog.paymentMethods.remove(parseObjectId(c.req.param('id')));
    return c.body(null, 204);
  });

  return r;
}
