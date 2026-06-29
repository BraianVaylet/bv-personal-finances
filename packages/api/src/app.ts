import { Hono } from 'hono';
import { env } from './lib/env';
import { errorHandler } from './middleware/error';
import { rateLimit } from './middleware/rateLimit';
import { securityHeaders } from './middleware/security';
import { authRoutes } from './routes/auth';
import { health } from './routes/health';
import { createServices } from './services';
import type { AppEnv } from './types';

/** Crea la app Hono con middleware + rutas bajo /api. Sin I/O (testeable). */
export function createApp(): Hono<AppEnv> {
  const app = new Hono<AppEnv>();
  app.use('*', securityHeaders);
  app.onError(errorHandler);

  const services = createServices();
  const api = new Hono<AppEnv>();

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
  api.route('/auth', authRoutes(services));
  // Próximas fases: '/categories', '/months', '/expenses', ...

  app.route('/api', api);
  return app;
}
