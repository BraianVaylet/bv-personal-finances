// Configuración por variables de entorno. Ver .env.example y docs/SECURITY.md §6.

function num(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) && value !== undefined && value !== '' ? n : fallback;
}

function bool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value === '') return fallback;
  return value === 'true' || value === '1';
}

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  PORT: num(process.env.PORT, 8787),
  MONGODB_URI: process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/bv_finances',
  SESSION_SECRET: process.env.SESSION_SECRET ?? 'dev-insecure-change-me',
  SESSION_TTL_DAYS: num(process.env.SESSION_TTL_DAYS, 30),
  COOKIE_SECURE: bool(process.env.COOKIE_SECURE, false),
  REGISTER_TOKENS: (process.env.REGISTER_TOKENS ?? '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean),
  MAX_USERS: num(process.env.MAX_USERS, 2),
  WEB_DIST: process.env.WEB_DIST ?? 'public',
  RATE_LIMIT_WINDOW_MS: num(process.env.RATE_LIMIT_WINDOW_MS, 60_000),
  RATE_LIMIT_MAX: num(process.env.RATE_LIMIT_MAX, 120),
  AUTH_RATE_LIMIT_MAX: num(process.env.AUTH_RATE_LIMIT_MAX, 10),
  LOGIN_MAX_ATTEMPTS: num(process.env.LOGIN_MAX_ATTEMPTS, 8),
  LOGIN_LOCK_MINUTES: num(process.env.LOGIN_LOCK_MINUTES, 15),
} as const;

export const isProd = env.NODE_ENV === 'production';
/** Cookies Secure en prod o si se fuerza por env. */
export const cookieSecure = env.COOKIE_SECURE || isProd;
