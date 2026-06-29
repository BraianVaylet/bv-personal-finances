// Enums canónicos del dominio + datos de seed. Única fuente de verdad (FE + BE).

export const CURRENCIES = ['ARS', 'USD'] as const;
export type Currency = (typeof CURRENCIES)[number];

export const PAYMENT_METHODS = ['efectivo', 'debito', 'mercadopago', 'lemon', 'credito'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  efectivo: 'Efectivo 💵',
  debito: 'Débito 💳',
  mercadopago: 'Mercado Pago 📱',
  lemon: 'Lemon 🍋',
  credito: 'Crédito 💳',
};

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
