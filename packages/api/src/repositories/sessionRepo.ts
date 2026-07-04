import { Session } from '../db/models';
import { env } from '../lib/env';
import { now } from '../lib/time';
import { randomToken, sha256 } from '../lib/tokens';

const ttlMs = () => env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;

// Cache en memoria del lookup de sesión: evita un round-trip a Mongo por CADA
// request autenticado (el costo dominante con Atlas remoto). Igual que el rate
// limiter, asume UNA instancia (ver docs/PERFORMANCE.md §3.4). Las revocaciones
// hechas por esta instancia invalidan al instante; la entrada vence sola a los
// 60s como red de seguridad.
const CACHE_TTL_MS = 60_000;
// Tope defensivo: con 2 usuarios reales nunca se alcanza; evita crecimiento sin límite.
const CACHE_MAX_ENTRIES = 1000;

interface CachedSession {
  userId: string;
  sessionExpiresAt: number;
  cachedAt: number;
}

export function createSessionRepo() {
  /** Clave: sha256(token) — nunca el token en claro. */
  const cache = new Map<string, CachedSession>();

  function cachePut(tokenHash: string, entry: CachedSession): void {
    if (cache.size >= CACHE_MAX_ENTRIES) cache.clear();
    cache.set(tokenHash, entry);
  }

  return {
    /** Crea una sesión, guarda el HASH del token y devuelve el token en claro. */
    async create(userId: string): Promise<string> {
      const token = randomToken();
      const tokenHash = sha256(token);
      const expiresAt = now() + ttlMs();
      await Session.create({ userId, tokenHash, expiresAt: new Date(expiresAt) });
      cachePut(tokenHash, { userId, sessionExpiresAt: expiresAt, cachedAt: now() });
      return token;
    },

    /** Resuelve el userId desde el token de la cookie (null si no existe o venció). */
    async resolveUserId(token: string): Promise<string | null> {
      const tokenHash = sha256(token);
      const ts = now();

      const hit = cache.get(tokenHash);
      if (hit && ts - hit.cachedAt < CACHE_TTL_MS && ts < hit.sessionExpiresAt) {
        return hit.userId;
      }

      const doc = await Session.findOne({ tokenHash }).lean();
      if (!doc) {
        cache.delete(tokenHash);
        return null;
      }
      const sessionExpiresAt = new Date(doc.expiresAt).getTime();
      if (sessionExpiresAt < ts) {
        cache.delete(tokenHash);
        await Session.deleteOne({ tokenHash });
        return null;
      }
      const userId = String(doc.userId);
      cachePut(tokenHash, { userId, sessionExpiresAt, cachedAt: ts });
      return userId;
    },

    async deleteByToken(token: string): Promise<void> {
      const tokenHash = sha256(token);
      cache.delete(tokenHash);
      await Session.deleteOne({ tokenHash });
    },

    /** Cierra todas las sesiones de un usuario (p. ej. tras recuperar la contraseña). */
    async deleteByUser(userId: string): Promise<void> {
      for (const [key, entry] of cache) {
        if (entry.userId === userId) cache.delete(key);
      }
      await Session.deleteMany({ userId });
    },
  };
}

export type SessionRepo = ReturnType<typeof createSessionRepo>;
