import type { MiddlewareHandler } from 'hono';
import { isCsrfValid } from '../lib/csrf';
import { csrfInvalid, unauthenticated } from '../lib/errors';
import { getSessionToken } from '../lib/session';
import type { SessionRepo } from '../repositories/sessionRepo';
import type { AppEnv } from '../types';

/** Exige sesión válida; expone userId en el contexto. */
export function requireAuth(sessions: SessionRepo): MiddlewareHandler<AppEnv> {
  return async (c, next) => {
    const token = getSessionToken(c);
    if (!token) throw unauthenticated();
    const userId = await sessions.resolveUserId(token);
    if (!userId) throw unauthenticated();
    c.set('userId', userId);
    await next();
  };
}

/** Exige token CSRF válido en mutaciones (double-submit). */
export const requireCsrf: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (!isCsrfValid(c)) throw csrfInvalid();
  await next();
};
