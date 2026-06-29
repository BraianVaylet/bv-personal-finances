// Backup simple: vuelca todas las colecciones a un JSON con timestamp.
// Portable (no requiere mongodump). Ver docs/SECURITY.md §7.
import 'dotenv/config';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import mongoose from 'mongoose';
import { connectDb, disconnectDb } from './connection';

async function dump(): Promise<void> {
  await connectDb();
  const db = mongoose.connection.db;
  if (!db) throw new Error('Sin conexión a la base.');

  const collections = await db.collections();
  const out: Record<string, unknown[]> = {};
  for (const col of collections) {
    out[col.collectionName] = await col.find().toArray();
  }

  const dir = process.env.BACKUP_DIR ?? resolve(process.cwd(), 'backups');
  mkdirSync(dir, { recursive: true });
  const file = resolve(dir, `backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  writeFileSync(file, JSON.stringify(out, null, 2), 'utf-8');

  const total = Object.values(out).reduce((s, arr) => s + arr.length, 0);
  console.log(`Backup OK → ${file} (${collections.length} colecciones, ${total} docs)`);
  await disconnectDb();
}

dump().catch((err) => {
  console.error('Backup falló:', err);
  process.exit(1);
});
