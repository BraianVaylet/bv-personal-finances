// Lógica de seed (idempotente) separada del runner CLI para poder testearla.
// $setOnInsert: no pisa ediciones del usuario al re-sembrar.
import { CARD_SEED, CATEGORY_SEED, MEMBER_SEED, SUBCATEGORY_SEED } from '@bv/shared';
import { Card, Category, Member, Subcategory } from './models';

export interface SeedCounts {
  members: number;
  categories: number;
  subcategories: number;
  cards: number;
}

/** Siembra catálogos. Asume una conexión Mongo ya abierta. */
export async function seedCatalog(): Promise<SeedCounts> {
  await Promise.all(
    MEMBER_SEED.map((m, i) =>
      Member.updateOne(
        { key: m.key },
        { $setOnInsert: { key: m.key, label: m.label, sort: i, archivedAt: null } },
        { upsert: true },
      ),
    ),
  );

  await Promise.all(
    CATEGORY_SEED.map((c, i) =>
      Category.updateOne(
        { label: c.label },
        { $setOnInsert: { label: c.label, emoji: c.emoji, sort: i, archivedAt: null } },
        { upsert: true },
      ),
    ),
  );

  for (const s of SUBCATEGORY_SEED) {
    const parent = await Category.findOne({ label: s.category }).lean();
    if (!parent) continue;
    await Subcategory.updateOne(
      { categoryId: parent._id, label: s.label },
      { $setOnInsert: { categoryId: parent._id, label: s.label, sort: 0, archivedAt: null } },
      { upsert: true },
    );
  }

  await Promise.all(
    CARD_SEED.map((c, i) =>
      Card.updateOne(
        { label: c.label },
        { $setOnInsert: { label: c.label, brand: c.brand, sort: i, archivedAt: null } },
        { upsert: true },
      ),
    ),
  );

  const [members, categories, subcategories, cards] = await Promise.all([
    Member.countDocuments(),
    Category.countDocuments(),
    Subcategory.countDocuments(),
    Card.countDocuments(),
  ]);
  return { members, categories, subcategories, cards };
}
