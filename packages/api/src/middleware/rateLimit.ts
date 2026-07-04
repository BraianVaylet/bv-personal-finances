import type { MiddlewareHandler } from 'hono';
import { rateLimited } from '../lib/errors';
import { now } from '../lib/time';
import type { AppEnv } from '../types';

interface Bucket {
  count: number;
  resetAt: number;
}

/**
 * IP del cliente detrás del proxy de Railway. Se toma la ÚLTIMA entrada de
 * x-forwarded-for: es la que agrega el proxy confiable. La primera la puede
 * inventar el cliente y permitiría evadir el límite.
 */
function clientIp(headers: { xff?: string; realIp?: string }): string {
  const last = headers.xff?.split(',').at(-1)?.trim();
  return last || headers.realIp || 'local';
}

/** Rate limiter en memoria (ventana fija por IP). Suficiente para una instancia. */
export function rateLimit(opts: {
  windowMs: number;
  max: number;
  prefix?: string;
}): MiddlewareHandler<AppEnv> {
  const buckets = new Map<string, Bucket>();
  const prefix = opts.prefix ?? 'g';

  // Barrido periódico de ventanas vencidas: sin esto el Map crece por siempre
  // (una entrada por IP vista). unref() para no retener el proceso en tests.
  const sweeper = setInterval(() => {
    const ts = now();
    for (const [key, bucket] of buckets) {
      if (bucket.resetAt < ts) buckets.delete(key);
    }
  }, opts.windowMs);
  sweeper.unref?.();

  return async (c, next) => {
    const ip = clientIp({
      xff: c.req.header('x-forwarded-for'),
      realIp: c.req.header('x-real-ip'),
    });
    const key = `${prefix}:${ip}`;
    const ts = now();
    const bucket = buckets.get(key);

    if (!bucket || bucket.resetAt < ts) {
      buckets.set(key, { count: 1, resetAt: ts + opts.windowMs });
    } else {
      bucket.count++;
      if (bucket.count > opts.max) {
        const retry = Math.ceil((bucket.resetAt - ts) / 1000);
        c.header('Retry-After', String(Math.max(retry, 1)));
        throw rateLimited();
      }
    }
    await next();
  };
}
