import { Hono } from 'hono';
import { compress } from 'hono/compress';
import { etag } from 'hono/etag';
import { env } from './lib/env';
import { errorHandler } from './middleware/error';
import { rateLimit } from './middleware/rateLimit';
import { securityHeaders } from './middleware/security';
import { authRoutes } from './routes/auth';
import { catalogRoutes } from './routes/catalog';
import { docsRoutes } from './routes/docs';
import { dollarSaleRoutes } from './routes/dollarSales';
import { expenseRoutes } from './routes/expenses';
import { exportRoutes } from './routes/export';
import { groupRoutes } from './routes/groups';
import { health } from './routes/health';
import { incomeRoutes } from './routes/incomes';
import { monthRoutes } from './routes/months';
import { recurringRoutes } from './routes/recurring';
import { reportRoutes } from './routes/reports';
import { summaryRoutes } from './routes/summary';
import { todoRoutes } from './routes/todos';
import { createServices } from './services';
import type { AppEnv } from './types';

/** Crea la app Hono con middleware + rutas bajo /api. Sin I/O (testeable). */
export function createApp(): Hono<AppEnv> {
  const app = new Hono<AppEnv>();
  // gzip para API + estáticos (solo si el cliente manda Accept-Encoding).
  app.use('*', compress());
  app.use('*', securityHeaders);
  app.onError(errorHandler);

  const services = createServices();
  const api = new Hono<AppEnv>();
  // ETag: respuestas repetidas devuelven 304 sin body (ahorra ancho de banda móvil).
  api.use('*', etag());

  // Rate limit a auth (fuerza bruta). Desactivado en tests.
  if (env.NODE_ENV !== 'test') {
    api.use(
      '/auth/*',
      rateLimit({
        windowMs: env.RATE_LIMIT_WINDOW_MS,
        max: env.AUTH_RATE_LIMIT_MAX,
        prefix: 'auth',
      }),
    );
  }

  api.route('/health', health);
  api.route('/', docsRoutes()); // /docs (Swagger UI) + /openapi.json
  api.route('/auth', authRoutes(services));
  api.route('/', catalogRoutes(services)); // /catalog, /categories, /subcategories, /cards, /members
  api.route('/', monthRoutes(services)); // /months
  api.route('/', expenseRoutes(services)); // /months/:ym/expenses, /expenses/:id
  api.route('/', incomeRoutes(services)); // /months/:ym/incomes, /incomes/:id
  api.route('/', dollarSaleRoutes(services)); // /months/:ym/dollar-sales, /dollar-sales/:id
  api.route('/', summaryRoutes(services)); // /months/:ym/summary
  api.route('/', groupRoutes(services)); // /groups (CRUD)
  api.route('/', reportRoutes(services)); // /months/:ym/by-category|by-card|by-tag|groups|/reports/trend
  api.route('/', recurringRoutes(services)); // /recurring + /months/:ym/apply-recurring
  api.route('/', todoRoutes(services)); // /todos (CRUD + reorder)
  api.route('/', exportRoutes(services)); // /months/:ym/export.csv

  app.route('/api', api);
  return app;
}
