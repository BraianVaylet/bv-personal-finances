# Arquitectura — BV Personal Finances

## 1. Principios

- **Reutilizar, no reinventar.** Espejamos `bv-easy-archery-battle`: monorepo
  pnpm, dominio compartido `@bv/shared`, auth de sesión httpOnly + CSRF, sistema
  de diseño, PWA. Cambiamos **solo** el motor de datos (SQLite → MongoDB).
- **Dominio puro y compartido.** Las reglas (validación, cálculos de resumen,
  formato de dinero) viven en `@bv/shared`, sin I/O, usadas por FE y BE → una sola
  fuente de verdad, testeable de forma aislada.
- **Capas estrictas en el BE.** `routes → services → repositories`. Nada de acceso
  a Mongo fuera de `repositories`.
- **El servidor manda con los números.** Resumen/Resto/totales se calculan en el
  BE con aggregations; el cliente nunca envía totales en los que confiemos.

## 2. Topología de despliegue (Railway)

```
┌───────────────────────────────────────────────┐
│  Servicio Node (Railway)                        │
│                                                 │
│   Hono server (@bv/api)                         │
│    ├─ /api/*  → JSON (auth, dominio)            │
│    └─ /*      → assets estáticos del build FE   │
│                                                 │
│         │  MONGODB_URI                          │
│         ▼                                       │
│   MongoDB (Railway plugin o Atlas)              │
└───────────────────────────────────────────────┘
        ▲ navegador (PWA instalable, @bv/web)
```

- El backend **sirve el FE** (SPA) y la API bajo `/api` → **un solo origen**, sin
  CORS, cookies simples (igual que archery).
- MongoDB como **plugin de Railway** o **Atlas** (free tier). Conexión por
  `MONGODB_URI` (variable de entorno).
- Un solo contenedor desplegable. Separable a futuro (§7).

> **Comparación con archery:** allá el dato persistente era un archivo SQLite en un
> volumen. Acá es una base MongoDB externa con su propia `MONGODB_URI`. El resto
> del contenedor (Hono sirviendo API + SPA) es idéntico.

## 3. Monorepo (pnpm workspaces)

```
bv-personal-finances/
├─ package.json            # scripts root (dev/build/test/lint)
├─ pnpm-workspace.yaml
├─ tsconfig.base.json
├─ biome.json              # lint + format
├─ Dockerfile              # multi-stage
├─ railway.json            # deploy
├─ .env.example
└─ packages/
   ├─ shared/   @bv/shared   # dominio puro (tipos, Zod, cálculos, dinero)
   ├─ api/      @bv/api      # Hono + Mongoose
   └─ web/      @bv/web      # React + Vite + Tailwind + TanStack Query + PWA
```

### `@bv/shared` (dominio)
```
src/
  constants.ts     # enums (currency, paymentMethod), seed de categorías/cards/members
  types.ts         # tipos de dominio y DTOs de API
  money.ts         # toMinor / fromMinor / formatMoney (centavos)
  summary.ts       # cálculo puro del Resumen/Resto a partir de arrays
  groups.ts        # evaluación pura de un grupo (selectores → match)
  schemas/         # Zod .strict() de inputs (auth, expense, income, dollarSale,
                   #   category, subcategory, card, group, month)
```

> Las funciones de `summary.ts`/`groups.ts` reciben **arrays ya leídos** y devuelven
> números; no saben de Mongo. El BE las puede usar para validar lo que computó la
> aggregation, y el FE para previews instantáneos.

### `@bv/api` (backend, capas)
```
routes  (HTTP + validación Zod)
  → services (negocio, orquestación, transacciones)
    → repositories (Mongoose: queries + aggregations)
middleware: auth, csrf, validate, error, security, rateLimit
lib:        crypto (argon2id), session, csrf, registerToken, errors
db:         connection (Mongoose), models/ (schemas), seed, indexes
```

- **Repositories** (uno por colección): `userRepo, sessionRepo, memberRepo,
  categoryRepo, subcategoryRepo, cardRepo, monthRepo, expenseRepo, incomeRepo,
  dollarSaleRepo, groupRepo`.
- **Services**: `authService, catalogService, monthService, expenseService,
  incomeService, dollarSaleService, summaryService, reportService, groupService`.
- **Routes**: `auth, catalog, categories, subcategories, cards, groups, members,
  months, expenses, incomes, dollarSales, reports, health`.

### `@bv/web` (frontend)
```
src/
  main.tsx App.tsx theme.tsx
  lib/        apiClient (CSRF), queryClient, pwaInstall, cn, errorMessage, money
  hooks/      useAuth, useCatalog, useMonths, useExpenses, useIncomes,
              useDollarSales, useSummary, useReports, useGroups
  components/ ui/ (copiado de archery), AppShell, ProtectedRoute,
              MonthSwitcher, MoneyText, CurrencyToggle, CategoryPicker,
              AmountInput, ExpenseRow, ExpenseForm, SummaryCard, GroupCard,
              StatTile, ThemeMenu, InstallButton, Charts
  pages/      Landing, Login, Register, Home, Expenses, ExpenseEdit, Incomes,
              Summary, Reports, Catalog, Settings
  styles/index.css
public/  theme-init.js, manifest, iconos, favicon
```

## 4. Modelo de datos (resumen)

DDL completo y schemas en [DATA_MODEL.md](DATA_MODEL.md). Entidades:

```
users ─< sessions                         (auth)
members            (catálogo: Braian, Mica)
categories ─< subcategories               (catálogo, archivable)
cards              (catálogo: Visa, Master)
groups             (reportes configurables)
months ─< expenses                        (gasto → category/subcategory/card)
months ─< incomes                         (salary | other)
months ─< dollarSales
```

Decisiones clave:
- **`yearMonth` denormalizado** en `expenses/incomes/dollarSales` → sumas por mes
  con índice, sin joins.
- **Dinero en enteros (centavos)** → sin errores de `float`.
- **Referencias por `id`** a categorías/subcategorías/tarjetas → editar el catálogo
  impacta en todo el histórico sin migrar datos.
- **Resumen calculado on-demand** con aggregation pipelines (no se denormaliza;
  el volumen de un hogar es chico, no hace falta rollups como en archery).

## 5. Flujos críticos

### Crear mes (con carryover)
```
POST /api/months  { yearMonth }
  → crea Month
  → lee restoManual del mes anterior
  → crea income type=other "Sobrante mes anterior" (ARS/USD)   (editable)
  (Fase 9: copiar gastos recurrentes desde plantillas)
```

### Alta/edición de gasto
```
POST /api/months/:ym/expenses  { date, categoryId, subcategoryId?, amount,
                                  currency, paymentMethod, cardId?, paidBy, tag?, description? }
  → Zod .strict() (regla: cardId requerido si paymentMethod=credito)
  → expenseRepo.insert (yearMonth derivado de date y validado contra :ym)
```

### Resumen del mes (aggregation)
```
GET /api/months/:ym/summary
  → expenseRepo.sumByCurrency(ym)
  → incomeRepo.sumByType(ym)
  → dollarSaleRepo.totals(ym)
  → summaryService combina (fórmulas de FUNCTIONAL.md §7) → { ingresos, gastos, restoAuto, restoManual }
```

### Evaluar un grupo (tabla 🟢)
```
GET /api/months/:ym/groups/:id
  → groupRepo.get(id)  → selectores [{type, ref}]
  → expenseRepo.sumByGroup(ym, selectores)  (aggregation $match $or → $group por moneda)
```

## 6. Estado y caché (FE)

- **TanStack Query** como capa de estado del servidor (cache por `["month", ym, ...]`,
  `staleTime`, invalidación puntual tras mutaciones).
- **Optimistic updates** al cargar/editar gastos → percepción instantánea, clave en
  mobile.
- Estado local mínimo (tema, acento, mes seleccionado) en `localStorage`.
- **Solo online** (como archery): la PWA cachea assets y GETs (`NetworkFirst`); sin
  cola de sync offline en el MVP.

## 7. Camino a separar FE/BE en repos

1. `@bv/shared` se publica como paquete versionado (git o registry privado).
2. `@bv/api` y `@bv/web` lo consumen como dependencia externa.
3. Cada uno a su repo; el FE apunta a la URL del BE (env var) y se habilita CORS.
   Sin cambios de lógica de dominio.
