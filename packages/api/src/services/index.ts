import { env, isProd } from '../lib/env';
import { type SessionRepo, createSessionRepo } from '../repositories/sessionRepo';
import { createUserRepo } from '../repositories/userRepo';
import { type AuthService, createAuthService } from './authService';

export interface Services {
  auth: AuthService;
  sessions: SessionRepo;
}

/** Cablea repositorios + servicios. Sin I/O al construir (Mongoose es lazy). */
export function createServices(): Services {
  const users = createUserRepo();
  const sessions = createSessionRepo();
  const auth = createAuthService(users, sessions, {
    registerTokens: env.REGISTER_TOKENS,
    maxUsers: env.MAX_USERS,
    isProd,
    loginMaxAttempts: env.LOGIN_MAX_ATTEMPTS,
    loginLockMinutes: env.LOGIN_LOCK_MINUTES,
  });
  return { auth, sessions };
}
