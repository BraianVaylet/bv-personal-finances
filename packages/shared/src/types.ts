// Tipos comunes de API. Los DTOs de dominio se agregan por fase.
import type { Currency, PaymentMethod } from './constants';

/** Códigos de error de la API. Forma del cuerpo: { error: { code, message, details? } }. */
export type ErrorCode =
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'CONFLICT'
  | 'INVALID_TOKEN'
  | 'RATE_LIMITED'
  | 'INTERNAL'
  | 'NETWORK';

export interface ErrorDetail {
  path: string;
  message: string;
}

/** Cuerpo de error estándar de la API. */
export interface ApiError {
  error: {
    code: ErrorCode;
    message: string;
    details?: ErrorDetail[];
  };
}

/** Usuario expuesto al cliente (sin hashes ni datos sensibles). */
export interface PublicUser {
  id: string;
  alias: string;
}

// ── Catálogos (Fase 2) ──────────────────────────────────────────────────────

export interface Category {
  id: string;
  label: string;
  emoji: string | null;
  color: string | null;
  sort: number;
  archivedAt: number | null;
}

export interface Subcategory {
  id: string;
  categoryId: string;
  label: string;
  emoji: string | null;
  sort: number;
  archivedAt: number | null;
}

/** Tarjeta de crédito (medio de pago). Nombre evita choque con el componente UI `Card`. */
export interface CreditCard {
  id: string;
  label: string;
  brand: string | null;
  sort: number;
  archivedAt: number | null;
}

export interface Member {
  id: string;
  key: string;
  label: string;
  color: string | null;
  sort: number;
  archivedAt: number | null;
}

/** Medio de pago (catálogo editable). requiresCard ⇒ pide elegir tarjeta. */
export interface PaymentMethodDef {
  id: string;
  key: string;
  label: string;
  emoji: string | null;
  requiresCard: boolean;
  sort: number;
  archivedAt: number | null;
}

/** Respuesta de GET /catalog: todo lo necesario para hidratar formularios. */
export interface Catalog {
  categories: Category[];
  subcategories: Subcategory[];
  cards: CreditCard[];
  members: Member[];
  paymentMethods: PaymentMethodDef[];
}

// ── Meses e ingresos (Fase 3 / 5) ───────────────────────────────────────────

export type MonthStatus = 'open' | 'closed';

export interface Month {
  yearMonth: string; // "YYYY-MM"
  status: MonthStatus;
  restoManualArs: number; // centavos
  restoManualUsd: number; // centavos
  note: string | null;
  closedAt: number | null;
  createdAt: number;
}

export type IncomeType = 'salary' | 'other';

export interface Income {
  id: string;
  yearMonth: string;
  type: IncomeType;
  member: string | null; // members.key (cuando type=salary)
  description: string | null; // (cuando type=other)
  amountArs: number; // centavos
  amountUsd: number; // centavos
  source: string | null; // "carryover" | "manual"
}

/** Plantilla de gasto recurrente (Fase 9). Sin fecha; se materializa por mes. */
export interface RecurringExpense {
  id: string;
  categoryId: string;
  subcategoryId: string | null;
  amount: number;
  currency: Currency;
  description: string | null;
  paidBy: string;
  paymentMethod: PaymentMethod;
  cardId: string | null;
  tag: string | null;
  active: boolean;
}

// ── Pendientes (v1.2) ───────────────────────────────────────────────────────

/** Tarea del checklist "Pendientes". `sort` es la posición manual (0-based). */
export interface Todo {
  id: string;
  title: string;
  notes: string | null;
  done: boolean;
  doneAt: number | null; // epoch ms; null si está pendiente
  sort: number;
  createdAt: number; // epoch ms
}

// ── Grupos y reportes (Fase 7) ──────────────────────────────────────────────

export type GroupSelectorType = 'category' | 'subcategory' | 'tag';

export interface GroupSelector {
  type: GroupSelectorType;
  refId: string | null; // category/subcategory id (si type ≠ tag)
  value: string | null; // texto del tag (si type = tag)
}

export interface Group {
  id: string;
  name: string;
  emoji: string | null;
  selectors: GroupSelector[];
  sort: number;
}

/** Total por una clave (categoría/tarjeta/tag/grupo) con columnas ARS y USD. */
export interface CategoryTotal {
  categoryId: string;
  ars: number;
  usd: number;
}
export interface CardTotal {
  cardId: string;
  ars: number;
  usd: number;
}
export interface TagTotal {
  tag: string;
  ars: number;
  usd: number;
}
export interface GroupTotal {
  id: string;
  name: string;
  emoji: string | null;
  ars: number;
  usd: number;
}

/** Punto de la serie histórica (Fase 8). */
export interface TrendPoint {
  yearMonth: string;
  ingresosArs: number;
  ingresosUsd: number;
  gastosArs: number;
  gastosUsd: number;
  restoArs: number;
  restoUsd: number;
}

// ── Resumen (Fase 6) ────────────────────────────────────────────────────────

export interface MoneyPair {
  ars: number; // centavos
  usd: number; // centavos
}

export interface Summary {
  ingresos: MoneyPair;
  gastos: MoneyPair; // gastos del mes SIN tarjeta de crédito (se pagan ahora)
  tarjeta: MoneyPair; // gastos con tarjeta de crédito (se pagan el mes siguiente)
  restoAuto: MoneyPair;
  restoManual: MoneyPair;
}

/** Venta de dólares (Fase 5). price = arsObtained / usdAmount (informativo). */
export interface DollarSale {
  id: string;
  yearMonth: string;
  date: number; // epoch ms
  usdAmount: number; // centavos USD vendidos
  arsObtained: number; // centavos ARS obtenidos
  price: number; // ARS por USD
  note: string | null;
}

// ── Gastos (Fase 4) ─────────────────────────────────────────────────────────

export interface Expense {
  id: string;
  yearMonth: string;
  date: number; // epoch ms
  categoryId: string;
  subcategoryId: string | null;
  amount: number; // centavos, > 0
  currency: Currency;
  description: string | null;
  paidBy: string; // members.key
  paymentMethod: PaymentMethod;
  cardId: string | null;
  tag: string | null;
}
