import { createMiddleware } from 'hono/factory';

/** Cabeceras de seguridad básicas. Ver docs/SECURITY.md §4. */
export const securityHeaders = createMiddleware(async (c, next) => {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Referrer-Policy', 'no-referrer');
  c.header('X-Frame-Options', 'DENY');
});
