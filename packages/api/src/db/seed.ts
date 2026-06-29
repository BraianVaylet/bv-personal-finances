// Seed idempotente. Se completa en Fase 2 (members, categories, subcategories,
// cards, groups). Por ahora valida la conexión y reporta qué se sembrará.
import { CARD_SEED, CATEGORY_SEED, MEMBER_SEED, SUBCATEGORY_SEED } from '@bv/shared';
import { connectDb, disconnectDb } from './connection';

async function seed(): Promise<void> {
  await connectDb();
  console.log('Conectado. Seed pendiente (Fase 2). Se sembrará:');
  console.log(`  members:       ${MEMBER_SEED.length}`);
  console.log(`  categories:    ${CATEGORY_SEED.length}`);
  console.log(`  subcategories: ${SUBCATEGORY_SEED.length}`);
  console.log(`  cards:         ${CARD_SEED.length}`);
  await disconnectDb();
}

seed().catch((err) => {
  console.error('Seed falló:', err);
  process.exit(1);
});
