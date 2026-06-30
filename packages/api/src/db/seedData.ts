// Lógica de seed (idempotente) separada del runner CLI para poder testearla.
// $setOnInsert: no pisa ediciones del usuario al re-sembrar.
import {
  CARD_SEED,
  CATEGORY_SEED,
  MEMBER_SEED,
  PAYMENT_METHOD_SEED,
  SUBCATEGORY_SEED,
} from '@bv/shared';
import { Card, Category, Group, Member, PaymentMethod, Subcategory } from './models';

export interface SeedCounts {
  members: number;
  categories: number;
  subcategories: number;
  cards: number;
  groups: number;
  paymentMethods: number;
}

// Grupos (tablas 🟢) definidos por labels; el seed los resuelve a ids.
const GROUP_DEFS: { name: string; emoji: string; cats?: string[]; subs?: [string, string][] }[] = [
  { name: 'Auto', emoji: '🚘', cats: ['Auto', 'Combustible'] },
  { name: 'Servicios', emoji: '🔌', cats: ['Luz', 'Gas', 'Internet', 'Celular'] },
  {
    name: 'Comida',
    emoji: '🍽️',
    cats: ['Comestibles', 'Carnicería', 'Panadería', 'Verdulería', 'PedidosYa', 'Compras'],
  },
  { name: 'Suscripciones', emoji: '📌', cats: ['Suscripciones'] },
  {
    name: 'Vivienda',
    emoji: '🏠',
    subs: [
      ['Alquiler', 'Alquiler'],
      ['Alquiler', 'Expensas'],
    ],
  },
];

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

  // Groups (resuelve labels → ids; upsert por name)
  const cats = await Category.find().lean();
  const subs = await Subcategory.find().lean();
  const catByLabel = new Map(cats.map((c) => [c.label, String(c._id)]));
  const subByKey = new Map<string, string>();
  for (const s of subs) {
    const parent = cats.find((c) => String(c._id) === String(s.categoryId));
    if (parent) subByKey.set(`${parent.label}|${s.label}`, String(s._id));
  }

  for (let i = 0; i < GROUP_DEFS.length; i++) {
    const def = GROUP_DEFS[i];
    if (!def) continue;
    const selectors: { type: string; refId: string | null; value: string | null }[] = [];
    for (const cat of def.cats ?? []) {
      const refId = catByLabel.get(cat);
      if (refId) selectors.push({ type: 'category', refId, value: null });
    }
    for (const [catLabel, subLabel] of def.subs ?? []) {
      const refId = subByKey.get(`${catLabel}|${subLabel}`);
      if (refId) selectors.push({ type: 'subcategory', refId, value: null });
    }
    await Group.updateOne(
      { name: def.name },
      { $setOnInsert: { name: def.name, emoji: def.emoji, selectors, sort: i } },
      { upsert: true },
    );
  }

  // Payment methods
  await Promise.all(
    PAYMENT_METHOD_SEED.map((m, i) =>
      PaymentMethod.updateOne(
        { key: m.key },
        {
          $setOnInsert: {
            key: m.key,
            label: m.label,
            emoji: m.emoji,
            requiresCard: m.requiresCard,
            sort: i,
            archivedAt: null,
          },
        },
        { upsert: true },
      ),
    ),
  );

  const [members, categories, subcategories, cards, groups, paymentMethods] = await Promise.all([
    Member.countDocuments(),
    Category.countDocuments(),
    Subcategory.countDocuments(),
    Card.countDocuments(),
    Group.countDocuments(),
    PaymentMethod.countDocuments(),
  ]);
  return { members, categories, subcategories, cards, groups, paymentMethods };
}
