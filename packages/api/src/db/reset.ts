// Borra la base (¡destructivo!). Útil en desarrollo. Se afina en Fase 2.
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDb, disconnectDb } from './connection';

async function reset(): Promise<void> {
  await connectDb();
  const db = mongoose.connection.db;
  if (db) {
    await db.dropDatabase();
    console.log('Base eliminada.');
  }
  await disconnectDb();
}

reset().catch((err) => {
  console.error('Reset falló:', err);
  process.exit(1);
});
