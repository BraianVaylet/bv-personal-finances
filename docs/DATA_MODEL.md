# Modelo de datos — BV Personal Finances (MongoDB)

## Convenciones

- **IDs:** `_id` por defecto de Mongo (`ObjectId`), serializado a `string` en la API.
- **Timestamps:** `createdAt` / `updatedAt` automáticos (`{ timestamps: true }`).
- **Dinero:** **enteros en centavos** (unidad mínima). Nunca `float`. Ver
  `@bv/shared/money.ts` (`toMinor`, `fromMinor`, `formatMoney`).
- **Fechas:** epoch ms (UTC) en `Number`. Se muestran en zona Argentina en el FE.
- **`yearMonth`:** `string "YYYY-MM"`. Denormalizado en colecciones transaccionales
  para filtrar por mes con índice.
- **Enums:** `string` con `enum` de Mongoose; el set canónico vive en `@bv/shared`.
- **Soft-archive:** catálogos usan `archivedAt: number | null` (no se borran si están
  en uso). Transacciones (`expenses`, `incomes`, `dollarSales`) sí se borran (hard).

> **Teaching note — Mongoose vs el SQL de archery.** En archery cada tabla tenía su
> `CREATE TABLE` + índices explícitos. En Mongo definís **Schemas** de Mongoose que
> cumplen el mismo rol: forma del documento, validación, índices. La diferencia de
> fondo: Mongo no hace JOINs cómodos, así que **denormalizamos** (`yearMonth` en cada
> gasto) y usamos **aggregation pipelines** para los reportes en vez de `GROUP BY`.

---

## Colecciones

### `users` (auth)
```ts
{
  alias: string,            // único
  passwordHash: string,     // argon2id
  recoveryQuestion?: string,
  recoveryAnswerHash?: string, // argon2id
  createdAt, updatedAt
}
```
Índices: `alias` único.

### `sessions` (auth)
```ts
{
  userId: ObjectId,         // ref users
  tokenHash: string,        // sha256(token de la cookie)
  expiresAt: number,        // epoch ms
  createdAt
}
```
Índices: `userId`; **TTL** sobre `expiresAt` (Mongo borra sesiones vencidas solo).

> **TTL index** = el equivalente Mongo a un cron de limpieza:
> `sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 })`.

### `members` (catálogo de personas)
```ts
{
  key: string,              // "braian" | "mica"  (único, estable)
  label: string,            // "Braian" | "Mica"
  color?: string,
  sort: number,
  archivedAt: number | null
}
```
Seed: Braian, Mica. Usado por `expenses.paidBy` e `incomes.member`.

### `categories`
```ts
{
  label: string,
  emoji?: string,
  color?: string,
  sort: number,
  archivedAt: number | null,
  createdAt, updatedAt
}
```
Índices: `archivedAt`, `sort`.
Reglas de borrado: hard-delete **solo** si no hay `expenses` ni `subcategories` que
la referencien (ver `categoryService`). Si hay → archivar.

### `subcategories`
```ts
{
  categoryId: ObjectId,     // ref categories
  label: string,
  emoji?: string,
  sort: number,
  archivedAt: number | null,
  createdAt, updatedAt
}
```
Índices: `categoryId`, `archivedAt`. Mismas reglas de borrado (solo si sin uso).

### `cards` (tarjetas de crédito)
```ts
{
  label: string,            // "Visa" | "Mastercard"
  brand?: string,           // "visa" | "master" | "amex" | ...
  sort: number,
  archivedAt: number | null
}
```
Seed: Visa, Mastercard. Usado por `expenses.cardId` cuando `paymentMethod=credito`.

### `months`
```ts
{
  yearMonth: string,        // "YYYY-MM"  (único)
  status: "open" | "closed",
  restoManualArs: number,   // centavos (cargado a mano al cierre)
  restoManualUsd: number,   // centavos
  note?: string,
  createdBy?: ObjectId,     // ref users
  closedAt?: number,
  createdAt, updatedAt
}
```
Índices: `yearMonth` único.

### `expenses`  ⭐ colección principal
```ts
{
  yearMonth: string,        // denormalizado, derivado de date
  date: number,             // epoch ms
  categoryId: ObjectId,     // ref categories
  subcategoryId?: ObjectId, // ref subcategories
  amount: number,           // centavos, > 0
  currency: "ARS" | "USD",
  description?: string,
  paidBy: string,           // members.key
  paymentMethod: "efectivo" | "debito" | "mercadopago" | "lemon" | "credito",
  cardId?: ObjectId,        // ref cards (requerido si paymentMethod=credito)
  tag?: string,             // subcategoría libre del mes
  createdBy?: ObjectId,
  createdAt, updatedAt
}
```
Índices:
```
{ yearMonth: 1, categoryId: 1 }
{ yearMonth: 1, cardId: 1 }
{ yearMonth: 1, tag: 1 }
{ yearMonth: 1, paidBy: 1 }
{ yearMonth: 1, date: -1 }   // listado del mes ordenado por fecha
```
Validación (Zod + service): `amount > 0`; `currency` obligatorio; si
`paymentMethod === "credito"` ⇒ `cardId` requerido; `yearMonth` derivado de `date`
debe coincidir con el `:ym` de la ruta.

### `incomes`  (sueldos + otros)
```ts
{
  yearMonth: string,
  type: "salary" | "other",
  member?: string,          // members.key (cuando type=salary)
  description?: string,     // cuando type=other (ej. "Sobrante mes anterior")
  amountArs: number,        // centavos
  amountUsd: number,        // centavos
  source?: "carryover" | "manual",  // marca el ingreso de carryover automático
  createdAt, updatedAt
}
```
Índices: `{ yearMonth: 1, type: 1 }`.

### `dollarSales`  (venta de dólares)
```ts
{
  yearMonth: string,
  date: number,
  usdAmount: number,        // centavos USD vendidos (CCL)
  arsObtained: number,      // centavos ARS obtenidos
  price?: number,           // calculado = arsObtained / usdAmount (informativo)
  note?: string,
  createdAt, updatedAt
}
```
Índices: `{ yearMonth: 1 }`.

### `groups`  (reportes 🟢 configurables)
```ts
{
  name: string,             // "Auto", "Vivienda", "Servicios", ...
  emoji?: string,
  selectors: Array<{
    type: "category" | "subcategory" | "tag",
    refId?: ObjectId,       // category/subcategory id (si type ≠ tag)
    value?: string          // texto del tag (si type = tag)
  }>,
  sort: number,
  createdAt, updatedAt
}
```
Índices: `sort`.

---

## Cálculos (aggregation pipelines)

> Todos viven en `repositories` (Mongoose `.aggregate()`); `summaryService` combina.

### Totales por categoría (= 🟢 Totales por Categoría)
```js
expenses.aggregate([
  { $match: { yearMonth } },
  { $group: { _id: { categoryId: "$categoryId", currency: "$currency" },
              total: { $sum: "$amount" } } },
])
```

### Por tarjeta (= 🟢 Tarjetas)
```js
expenses.aggregate([
  { $match: { yearMonth, paymentMethod: "credito" } },
  { $group: { _id: { cardId: "$cardId", currency: "$currency" },
              total: { $sum: "$amount" } } },
])
```

### Por tag (= tabla Filtros)
```js
expenses.aggregate([
  { $match: { yearMonth, tag: { $ne: null } } },
  { $group: { _id: { tag: "$tag", currency: "$currency" }, total: { $sum: "$amount" } } },
])
```

### Grupo configurable
```js
// selectores → condición $or
const or = selectors.map(s =>
  s.type === "category"    ? { categoryId: s.refId } :
  s.type === "subcategory" ? { subcategoryId: s.refId } :
                             { tag: s.value });
expenses.aggregate([
  { $match: { yearMonth, $or: or } },
  { $group: { _id: "$currency", total: { $sum: "$amount" } } },
])
```

### Resumen del mes (combina varias)
```
ingresosArs = Σ incomes.amountArs + Σ dollarSales.arsObtained
ingresosUsd = Σ incomes.amountUsd
gastosArs   = Σ expenses(currency=ARS).amount
gastosUsd   = Σ expenses(currency=USD).amount + Σ dollarSales.usdAmount
restoAutoArs = ingresosArs − gastosArs
restoAutoUsd = ingresosUsd − gastosUsd
```
(implementado en `@bv/shared/summary.ts` como función pura para testear sin DB).

---

## Seeds (`db/seed.ts`)

1. **members:** Braian, Mica.
2. **categories:** las ~37 de la planilla (ver FUNCTIONAL §3). Archivar
   "Tarj. Master/Visa 💳" (reemplazadas por `cards`).
3. **subcategories:** Suscripciones→{Netflix, CrunchyRoll, HBO Max, Meli+, ARCA,
   YouTube, Spotify, IA}; Auto→{Seguro, VTV, Patente, Service, Lavado,
   Estacionamiento}; Alquiler→{Alquiler, Expensas}.
4. **cards:** Visa, Mastercard.
5. **groups:** Auto, Vivienda, Servicios, Suscripciones, Comida (con sus selectores).

> El seed es **idempotente** (upsert por `key`/`label`) para poder correrlo varias
> veces sin duplicar.
