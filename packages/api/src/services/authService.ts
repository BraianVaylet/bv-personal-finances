import {
  type LoginInput,
  type PublicUser,
  type RecoveryInput,
  type RegisterInput,
  normalizeAnswer,
} from '@bv/shared';
import {
  conflict,
  forbidden,
  invalidToken,
  notFound,
  rateLimited,
  unauthenticated,
} from '../lib/errors';
import { getDummyHash, hashSecret, verifySecret } from '../lib/hash';
import { now } from '../lib/time';
import type { SessionRepo } from '../repositories/sessionRepo';
import type { UserRepo } from '../repositories/userRepo';

/** Config inyectable (desde env) — facilita los tests. */
export interface AuthConfig {
  registerTokens: string[];
  maxUsers: number;
  isProd: boolean;
  loginMaxAttempts: number;
  loginLockMinutes: number;
}

export function createAuthService(users: UserRepo, sessions: SessionRepo, config: AuthConfig) {
  /** Valida el token de registro (lista en config, un solo uso). */
  async function checkRegisterToken(token?: string): Promise<void> {
    const allowed = config.registerTokens;
    if (allowed.length === 0) {
      // Sin tokens configurados: en prod el registro queda cerrado; en dev se permite.
      if (config.isProd) throw forbidden('El registro está deshabilitado.');
      return;
    }
    if (!token || !allowed.includes(token)) throw invalidToken();
    if (await users.existsByUsedToken(token)) throw invalidToken('Ese token ya fue utilizado.');
  }

  return {
    async register(input: RegisterInput): Promise<{ user: PublicUser; token: string }> {
      await checkRegisterToken(input.registerToken);

      if ((await users.count()) >= config.maxUsers) {
        throw forbidden('Se alcanzó el máximo de usuarios.');
      }
      if (await users.findByAlias(input.alias)) {
        throw conflict('Ese alias ya está en uso.');
      }

      const passwordHash = await hashSecret(input.password);
      const recoveryAnswerHash = input.recoveryAnswer
        ? await hashSecret(normalizeAnswer(input.recoveryAnswer))
        : undefined;

      const user = await users.create({
        alias: input.alias,
        passwordHash,
        recoveryQuestion: input.recoveryQuestion,
        recoveryAnswerHash,
        usedRegisterToken: input.registerToken,
      });
      const token = await sessions.create(user.id);
      return { user, token };
    },

    async login({ alias, password }: LoginInput): Promise<{ user: PublicUser; token: string }> {
      const row = await users.findByAlias(alias);

      // Bloqueo activo por intentos fallidos.
      if (row?.lockedUntil && row.lockedUntil > now()) throw rateLimited();

      // Alias inexistente: igualar tiempo verificando contra un hash dummy.
      if (!row) {
        await verifySecret(await getDummyHash(), password);
        throw unauthenticated('Alias o contraseña incorrectos.');
      }

      const ok = await verifySecret(row.passwordHash, password);
      if (!ok) {
        const failed = row.failedAttempts + 1;
        const lockUntil =
          failed >= config.loginMaxAttempts ? now() + config.loginLockMinutes * 60 * 1000 : null;
        await users.setAttempts(row.id, failed, lockUntil);
        throw unauthenticated('Alias o contraseña incorrectos.');
      }

      await users.setAttempts(row.id, 0, null);
      const token = await sessions.create(row.id);
      return { user: { id: row.id, alias: row.alias }, token };
    },

    async logout(token: string): Promise<void> {
      await sessions.deleteByToken(token);
    },

    async me(userId: string): Promise<PublicUser | null> {
      return users.findPublicById(userId);
    },

    async aliasAvailable(alias: string): Promise<boolean> {
      return (await users.findByAlias(alias)) === null;
    },

    /** Paso 1 de recuperación: la pregunta de seguridad del alias. */
    async recoveryQuestion(alias: string): Promise<string> {
      const row = await users.findByAlias(alias);
      if (!row?.recoveryQuestion) throw notFound('No hay recuperación configurada para ese alias.');
      return row.recoveryQuestion;
    },

    /** Paso 2: responde la pregunta y define una nueva contraseña. */
    async recoveryReset({ alias, answer, newPassword }: RecoveryInput): Promise<void> {
      const row = await users.findByAlias(alias);
      const ok = await verifySecret(
        row?.recoveryAnswerHash ?? (await getDummyHash()),
        normalizeAnswer(answer),
      );
      if (!row || !ok) throw unauthenticated('La respuesta no es correcta.');
      const newHash = await hashSecret(newPassword);
      await users.updatePassword(row.id, newHash);
      await sessions.deleteByUser(row.id); // invalida sesiones previas
    },
  };
}

export type AuthService = ReturnType<typeof createAuthService>;
