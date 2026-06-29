import { Session } from '../db/models';
import { env } from '../lib/env';
import { randomToken, sha256 } from '../lib/tokens';

const ttlMs = () => env.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000;

export function createSessionRepo() {
  return {
    /** Crea una sesión, guarda el HASH del token y devuelve el token en claro. */
    async create(userId: string): Promise<string> {
      const token = randomToken();
      await Session.create({
        userId,
        tokenHash: sha256(token),
        expiresAt: new Date(Date.now() + ttlMs()),
      });
      return token;
    },

    /** Resuelve el userId desde el token de la cookie (null si no existe o venció). */
    async resolveUserId(token: string): Promise<string | null> {
      const doc = await Session.findOne({ tokenHash: sha256(token) }).lean();
      if (!doc) return null;
      if (new Date(doc.expiresAt).getTime() < Date.now()) {
        await Session.deleteOne({ tokenHash: sha256(token) });
        return null;
      }
      return String(doc.userId);
    },

    async deleteByToken(token: string): Promise<void> {
      await Session.deleteOne({ tokenHash: sha256(token) });
    },

    /** Cierra todas las sesiones de un usuario (p. ej. tras recuperar la contraseña). */
    async deleteByUser(userId: string): Promise<void> {
      await Session.deleteMany({ userId });
    },
  };
}

export type SessionRepo = ReturnType<typeof createSessionRepo>;
