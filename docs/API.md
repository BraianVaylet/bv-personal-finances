# API — BV Personal Finances

> **Docs interactivas:** `GET /api/docs` (Swagger UI) · spec en `GET /api/openapi.json`.
> **Postman/curl:** ver [API_CLIENTS.md](API_CLIENTS.md) y [postman/](postman/).

Base `/api`. JSON. **Auth por cookie de sesión**; toda **mutación** (POST/PATCH/
DELETE) exige header `x-csrf-token`. Validación con **Zod `.strict()`** (rechaza
campos desconocidos). Errores con forma:

```json
{ "error": { "code": "STRING_CODE", "message": "humano", "details": {} } }
```

Códigos comunes: `UNAUTHENTICATED` (401), `FORBIDDEN` (403), `NOT_FOUND` (404),
`VALIDATION` (422), `CONFLICT` (409, ej. borrar categoría en uso),
`INVALID_TOKEN` (registro), `RATE_LIMITED` (429).

> Los datos financieros son **compartidos** (un solo hogar): no hay chequeo de
> ownership por usuario, pero **todo** requiere sesión válida.

---

## Auth  *(reutilizado de archery, ajustado a token de registro)*

| Método | Ruta | Body / Notas |
|---|---|---|
| POST | `/auth/register` | `{ alias, password, registerToken, recoveryQuestion?, recoveryAnswer? }` — valida `registerToken` antes de crear (ver SECURITY) |
| POST | `/auth/login` | `{ alias, password }` → set-cookie sesión |
| POST | `/auth/logout` | cierra sesión |
| GET | `/auth/me` | usuario actual o 401 |
| GET | `/auth/csrf` | asegura/devuelve token CSRF |
| POST | `/auth/recover` | recuperación por pregunta |

## Catálogo agregado

| Método | Ruta | Devuelve |
|---|---|---|
| GET | `/catalog` | `{ categories, subcategories, cards, members, groups }` (todo lo no archivado, para hidratar formularios de una) |

## Categorías

| GET | `/categories?includeArchived=false` | lista |
| POST | `/categories` | `{ label, emoji?, color? }` |
| PATCH | `/categories/:id` | edita (impacta histórico) |
| POST | `/categories/:id/archive` | archiva / desarchiva (`{ archived: bool }`) |
| DELETE | `/categories/:id` | **409** si está en uso; borra solo si nunca se usó |

## Subcategorías

| GET | `/subcategories?categoryId=&includeArchived=false` | lista |
| POST | `/subcategories` | `{ categoryId, label, emoji? }` |
| PATCH | `/subcategories/:id` | edita |
| POST | `/subcategories/:id/archive` | archiva / desarchiva |
| DELETE | `/subcategories/:id` | **409** si está en uso |

## Tarjetas

| GET | `/cards?includeArchived=false` | lista |
| POST | `/cards` | `{ label, brand? }` |
| PATCH | `/cards/:id` | edita |
| POST | `/cards/:id/archive` | archiva / desarchiva |

## Miembros

| GET | `/members` | Braian, Mica |
| PATCH | `/members/:key` | edita label/color (raro) |

## Grupos (reportes 🟢 configurables)

| GET | `/groups` | lista de definiciones |
| POST | `/groups` | `{ name, emoji?, selectors[] }` |
| PATCH | `/groups/:id` | edita nombre/selectores |
| DELETE | `/groups/:id` | borra la definición (no toca gastos) |

`selectors[]`: `{ type: "category"|"subcategory"|"tag", refId?, value? }`.

## Meses

| GET | `/months` | lista (orden desc por `yearMonth`) |
| POST | `/months` | `{ yearMonth }` → crea + **carryover** del `restoManual` previo |
| GET | `/months/:ym` | detalle: `{ month, summary }` |
| PATCH | `/months/:ym` | `{ restoManualArs?, restoManualUsd?, status?, note? }` |

## Gastos

| GET | `/months/:ym/expenses` | filtros query: `categoryId, subcategoryId, cardId, paidBy, currency, paymentMethod, tag, q` (texto en `description`) |
| POST | `/months/:ym/expenses` | crea (ver body abajo) |
| PATCH | `/expenses/:id` | edita cualquier campo |
| DELETE | `/expenses/:id` | borra (hard) |

Body de alta:
```json
{
  "date": 1751212800000,
  "categoryId": "...",
  "subcategoryId": "...",
  "amount": 123456,
  "currency": "ARS",
  "paymentMethod": "credito",
  "cardId": "...",
  "paidBy": "braian",
  "tag": "vacaciones-bariloche",
  "description": "Cena"
}
```
Reglas: `amount > 0`; si `paymentMethod="credito"` ⇒ `cardId` requerido; el
`yearMonth` derivado de `date` debe coincidir con `:ym`.

## Ingresos

| GET | `/months/:ym/incomes?type=salary\|other` | lista |
| POST | `/months/:ym/incomes` | salary: `{ type:"salary", member, amountArs, amountUsd }` · other: `{ type:"other", description, amountArs, amountUsd }` |
| PATCH | `/incomes/:id` | edita |
| DELETE | `/incomes/:id` | borra |

## Venta de dólares

| GET | `/months/:ym/dollar-sales` | lista |
| POST | `/months/:ym/dollar-sales` | `{ date, usdAmount, arsObtained, note? }` (`price` lo calcula el server) |
| PATCH | `/dollar-sales/:id` | edita |
| DELETE | `/dollar-sales/:id` | borra |

## Reportes

| GET | `/months/:ym/summary` | Resumen + Resto (ARS/USD). Ver forma abajo |
| GET | `/months/:ym/by-category` | totales por categoría (ARS/USD) |
| GET | `/months/:ym/by-card` | totales por tarjeta (ARS/USD) |
| GET | `/months/:ym/by-tag` | totales por tag (= Filtros) |
| GET | `/months/:ym/groups` | todos los grupos evaluados para el mes |
| GET | `/months/:ym/groups/:id` | un grupo + su desglose |

Forma de `/summary`:
```json
{
  "ingresos":   { "ars": 5000000, "usd": 120000 },
  "gastos":     { "ars": 3200000, "usd": 80000 },
  "restoAuto":  { "ars": 1800000, "usd": 40000 },
  "restoManual":{ "ars": 1750000, "usd": 40000 }
}
```
(importes en centavos; el FE formatea con `formatMoney`).

## Salud

| GET | `/health` | `{ ok: true }` + estado de conexión Mongo |

---

## Notas de implementación

- **Validación compartida:** los Zod de `@bv/shared/schemas` se usan en el form del
  FE (mensajes de error) y en el parseo del BE. Una sola definición.
- **El server recalcula:** `price` de venta de dólares y **todos** los totales de
  reportes/summary se calculan en el BE; el cliente nunca los manda.
- **Idempotencia de catálogos:** archivar/desarchivar es idempotente.
- **Paginación:** el listado de gastos de un mes es chico (decenas); no se pagina en
  el MVP. Si crece, agregar `?limit&cursor`.
