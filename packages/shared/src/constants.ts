// Enums canónicos del dominio + datos de seed. Única fuente de verdad (FE + BE).

export const CURRENCIES = ['ARS', 'USD'] as const;
export type Currency = (typeof CURRENCIES)[number];

// Los medios de pago son un catálogo editable (ver paymentMethods). PaymentMethod
// es la `key` del medio (string), no un enum cerrado.
export type PaymentMethod = string;

export const PAYMENT_METHODS = ['efectivo', 'debito', 'mercadopago', 'lemon', 'credito'] as const;

/** Etiquetas de fallback para las keys sembradas (la UI usa el catálogo). */
export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  efectivo: 'Efectivo 💵',
  debito: 'Débito 💳',
  mercadopago: 'Mercado Pago 📱',
  lemon: 'Lemon 🍋',
  credito: 'Crédito 💳',
};

export interface PaymentMethodSeed {
  key: string;
  label: string;
  emoji: string;
  requiresCard: boolean;
}
export const PAYMENT_METHOD_SEED: readonly PaymentMethodSeed[] = [
  { key: 'efectivo', label: 'Efectivo', emoji: '💵', requiresCard: false },
  { key: 'debito', label: 'Débito', emoji: '💳', requiresCard: false },
  { key: 'mercadopago', label: 'Mercado Pago', emoji: '📱', requiresCard: false },
  { key: 'lemon', label: 'Lemon', emoji: '🍋', requiresCard: false },
  { key: 'credito', label: 'Crédito', emoji: '💳', requiresCard: true },
];

// ── Seeds (db/seed.ts los carga de forma idempotente) ──────────────────────

export interface MemberSeed {
  key: string;
  label: string;
}
export const MEMBER_SEED: readonly MemberSeed[] = [
  { key: 'braian', label: 'Braian' },
  { key: 'mica', label: 'Mica' },
];

export interface CardSeed {
  label: string;
  brand: string;
}
export const CARD_SEED: readonly CardSeed[] = [
  { label: 'Visa', brand: 'visa' },
  { label: 'Mastercard', brand: 'master' },
];

export interface CategorySeed {
  label: string;
  emoji: string;
}
/** Categorías de la planilla original. Las "Tarj. *" se omiten: las reemplaza el modelo de tarjetas. */
export const CATEGORY_SEED: readonly CategorySeed[] = [
  { label: 'Agua', emoji: '💧' },
  { label: 'Alquiler', emoji: '🏠' },
  { label: 'Arquería', emoji: '🏹' },
  { label: 'Auto', emoji: '🚘' },
  { label: 'Braian', emoji: '🟢' },
  { label: 'Carnicería', emoji: '🐔' },
  { label: 'Celular', emoji: '📱' },
  { label: 'Combustible', emoji: '⛽️' },
  { label: 'Comestibles', emoji: '🍪' },
  { label: 'Compras', emoji: '🛍️' },
  { label: 'Ejercicio', emoji: '🏋️' },
  { label: 'Depilación', emoji: '🦵' },
  { label: 'Donaciones', emoji: '👍' },
  { label: 'Estudio', emoji: '📚' },
  { label: 'Farmacia', emoji: '💊' },
  { label: 'Gas', emoji: '🔥' },
  { label: 'Globant', emoji: '💻' },
  { label: 'Internet', emoji: '📡' },
  { label: 'Inversiones', emoji: '💰' },
  { label: 'Luz', emoji: '⚡' },
  { label: 'Mica', emoji: '💜' },
  { label: 'Michies', emoji: '🐈' },
  { label: 'Otros', emoji: '💸' },
  { label: 'Panadería', emoji: '🥐' },
  { label: 'PedidosYa', emoji: '🛵' },
  { label: 'Peluquería', emoji: '✂️' },
  { label: 'Reintegros', emoji: '💵' },
  { label: 'Salidas', emoji: '🍸' },
  { label: 'SUBE', emoji: '🚌' },
  { label: 'Sullair', emoji: '🚜' },
  { label: 'Suscripciones', emoji: '📌' },
  { label: 'Viajes', emoji: '🚖' },
  { label: 'Vacaciones', emoji: '🏖️' },
  { label: 'Verdulería', emoji: '🍅' },
  { label: 'Viajes aéreos', emoji: '✈️' },
  // Pago de resúmenes de tarjeta del mes anterior (se cargan como gasto).
  { label: 'Tarjeta Crédito VISA', emoji: '💳' },
  { label: 'Tarjeta Crédito MASTERCARD', emoji: '💳' },
  { label: 'Tarjeta Crédito MELI', emoji: '💳' },
];

export interface SubcategorySeed {
  category: string; // label de la categoría padre
  label: string;
}
export const SUBCATEGORY_SEED: readonly SubcategorySeed[] = [
  { category: 'Suscripciones', label: 'Netflix' },
  { category: 'Suscripciones', label: 'CrunchyRoll' },
  { category: 'Suscripciones', label: 'HBO Max' },
  { category: 'Suscripciones', label: 'Meli+' },
  { category: 'Suscripciones', label: 'ARCA' },
  { category: 'Suscripciones', label: 'YouTube' },
  { category: 'Suscripciones', label: 'Spotify' },
  { category: 'Suscripciones', label: 'IA' },
  { category: 'Auto', label: 'Seguro' },
  { category: 'Auto', label: 'VTV' },
  { category: 'Auto', label: 'Patente' },
  { category: 'Auto', label: 'Service' },
  { category: 'Auto', label: 'Lavado' },
  { category: 'Auto', label: 'Estacionamiento' },
  { category: 'Alquiler', label: 'Alquiler' },
  { category: 'Alquiler', label: 'Expensas' },
];
