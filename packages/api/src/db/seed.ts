// Runner CLI del seed (pnpm db:seed). La lógica vive en seedData.ts.
import 'dotenv/config';
import { connectDb, disconnectDb } from './connection';
import { ensureIndexes } from './models';
import { seedCatalog } from './seedData';

async function main(): Promise<void> {
  await connectDb();
  await ensureIndexes();
  const counts = await seedCatalog();
  console.log(
    `Seed OK → members:${counts.members} categories:${counts.categories} subcategories:${counts.subcategories} cards:${counts.cards} groups:${counts.groups} paymentMethods:${counts.paymentMethods}`,
  );
  await disconnectDb();
}

main().catch((err) => {
  console.error('Seed falló:', err);
  process.exit(1);
});
