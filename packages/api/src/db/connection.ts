// Conexión a MongoDB vía Mongoose. Único punto que difiere de bv-easy-archery-battle
// (que usaba better-sqlite3). Ver docs/ARCHITECTURE.md §2.
import mongoose from 'mongoose';
import { env } from '../lib/env';

let connecting: Promise<typeof mongoose> | null = null;

/** Conecta (idempotente: reusa la conexión si ya existe o está en curso). */
export async function connectDb(uri: string = env.MONGODB_URI): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) return mongoose;
  if (!connecting) {
    mongoose.set('strictQuery', true);
    connecting = mongoose
      .connect(uri, {
        // App chica: 10 sockets alcanzan y no comen las conexiones del tier free de Atlas.
        maxPoolSize: 10,
        // Mantiene 1 socket caliente: la primera query tras un rato idle no paga handshake.
        minPoolSize: 1,
        serverSelectionTimeoutMS: 10_000,
      })
      .catch((err) => {
        // Si falla, soltar la promise: un próximo connectDb() puede reintentar
        // (sin esto quedaría cacheada la promise rechazada para siempre).
        connecting = null;
        throw err;
      });
  }
  return connecting;
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
  connecting = null;
}

const STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'] as const;

/** Estado legible de la conexión, para /api/health. */
export function dbState(): string {
  // readyState incluye 99 (uninitialized) fuera de la tupla; se castea a number.
  const state = mongoose.connection.readyState as number;
  return STATES[state] ?? 'unknown';
}
