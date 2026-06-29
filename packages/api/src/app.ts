import { Hono } from 'hono';
import { errorHandler } from './middleware/error';
import { securityHeaders } from './middleware/security';
import { health } from './routes/health';

/** Crea la app Hono con middleware + rutas bajo /api. Sin I/O (testeable). */
export function createApp(): Hono {
  const app = new Hono();
  app.use('*', securityHeaders);
  app.onError(errorHandler);

  const api = new Hono();
  api.route('/health', health);
  // Próximas fases: api.route('/auth', auth), '/categories', '/months', ...

  app.route('/api', api);
  return app;
}
