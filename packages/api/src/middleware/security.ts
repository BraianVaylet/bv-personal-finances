import { createMiddleware } from 'hono/factory';
import { isProd } from '../lib/env';

// 180 días: suficiente para que los navegadores fijen HTTPS sin comprometerse a años.
const HSTS_MAX_AGE_SECONDS = 60 * 60 * 24 * 180;

/** Cabeceras de seguridad básicas. Ver docs/SECURITY.md §4. */
export const securityHeaders = createMiddleware(async (c, next) => {
  await next();
  c.header('X-Content-Type-Options', 'nosniff');
  c.header('Referrer-Policy', 'no-referrer');
  c.header('X-Frame-Options', 'DENY');
  // La app no usa cámara/micrófono/geolocalización: negarlos explícitamente.
  c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  // HSTS solo en prod (Railway termina TLS); en dev local rompería http://localhost.
  if (isProd) {
    c.header('Strict-Transport-Security', `max-age=${HSTS_MAX_AGE_SECONDS}; includeSubDomains`);
  }
});
