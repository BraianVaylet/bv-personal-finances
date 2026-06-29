// Configuración por variables de entorno. Ver .env.example y docs/SECURITY.md §6.

function num(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) && value !== undefined && value !== '' ? n : fallback;
}

export const env = {
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  PORT: num(process.env.PORT, 8787),
  MONGODB_URI: process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/bv_finances',
  SESSION_SECRET: process.env.SESSION_SECRET ?? 'dev-insecure-change-me',
  REGISTER_TOKENS: (process.env.REGISTER_TOKENS ?? '')
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean),
  MAX_USERS: num(process.env.MAX_USERS, 2),
  WEB_DIST: process.env.WEB_DIST ?? 'public',
} as const;

export const isProd = env.NODE_ENV === 'production';
