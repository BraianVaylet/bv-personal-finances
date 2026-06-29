# Plan de acción — BV Personal Finances

Tareas **chicas**, agrupadas por fase, para construir de a partes. Cada tarea tiene
**capa** (BE/FE/SHARED/INFRA), **depende de**, **criterio de aceptación** y, cuando
aporta, una **nota didáctica**.

## Estado

- [x] **Fase 0** — Scaffolding (`1673677`)
- [x] **Fase 1** — Auth (`888e8b6`)
- [x] **Fase 2** — Catálogos (`6f458c1`)
- [x] **Fase 3** — Meses + carryover (`d051ce5`)
- [x] **Fase 4** — Gastos (`f3e4b86`)
- [x] **Fase 5** — Ingresos + venta USD (`03bb5c7`)
- [x] **Fase 6** — Resumen y Resto (`d6cdca2`)
- [x] **Fase 7** — Reportes y grupos 🟢 (**MVP completo**)
- [x] **Fase 8** — Dashboard y gráficos
- [x] **Fase 9** — Recurrentes, export CSV, backup (9.4 ciclos de tarjeta y 9.5 presupuestos quedan como _futuro_)

**Convención de IDs:** `FASE.N` (ej. `2.3`). Prefijo de capa en el título.

**Orden recomendado:** completar una fase antes de pasar a la siguiente; dentro de
una fase, respetar las dependencias. Las fases 1–7 son el **MVP funcional** (paridad
con la planilla + mejoras pedidas). 8–9 son valor agregado.

> **Cómo trabajar cada tarea (TDD liviano):** para lógica de `@bv/shared` y
> `services`, escribir el test primero (Vitest). Para FE, test de componente cuando
> tenga lógica; si es solo maquetado, alcanza con verificación visual. Ver skill
> `tdd`.

---

## ✅ Fase 0 — Scaffolding e infraestructura · **COMPLETA** (commit `1673677`)

- **0.1 · INFRA — Monorepo base.** pnpm workspaces + `packages/{shared,api,web}`,
  `tsconfig.base.json`, `biome.json`, scripts root (`dev/build/test/lint/typecheck`).
  *Copiar de archery y renombrar a `@bv/*`.*
  **Aceptación:** `pnpm i` y `pnpm typecheck` pasan en los 3 paquetes vacíos.

- **0.2 · INFRA — Conexión MongoDB.** `@bv/api/db/connection.ts` (Mongoose),
  `MONGODB_URI` desde env, `GET /health` que reporta estado de conexión.
  **Aceptación:** `/health` → `{ ok:true }` con Mongo arriba; falla claro sin URI.
  **Nota:** acá es el único punto que difiere de archery (allá era better-sqlite3).

- **0.3 · INFRA — Hono sirve API + SPA.** `/api/*` → JSON; `/*` → build del FE.
  Middlewares base: `error`, `security`, `rateLimit` (portar de archery).
  **Aceptación:** server levanta; `/api/health` y la SPA responden en el mismo origen.

- **0.4 · INFRA — Deploy Railway.** `Dockerfile` multi-stage, `railway.json`,
  `.env.example`. Mongo como plugin Railway o Atlas.
  **Aceptación:** deploy verde; `/health` OK en la URL pública.

- **0.5 · FE — Sistema de diseño.** Copiar tokens CSS, `theme.tsx`,
  `public/theme-init.js`, `components/ui/`, `AppShell`, PWA (ver [DESIGN.md](DESIGN.md)).
  **Aceptación:** app monta con tema claro/oscuro + acento configurable; PWA instalable.

---

## ✅ Fase 1 — Autenticación (token de registro) · **COMPLETA** (commit `888e8b6`)

- **1.1 · SHARED — Schemas de auth.** Zod: `RegisterInput` (con `registerToken`),
  `LoginInput`, `RecoverInput`.
- **1.2 · BE — `users`/`sessions` + crypto.** Modelos Mongoose, `argon2id`, sesión
  httpOnly, `tokenHash`, índice **TTL** en `sessions.expiresAt`. *(portar de archery)*
- **1.3 · BE — Token de registro.** `registerToken` validado contra `REGISTER_TOKENS`,
  consumo único, `MAX_USERS`. Ver [SECURITY.md](SECURITY.md).
  **Aceptación:** registro con token válido OK; sin token / token usado → `401`;
  3er usuario rechazado.
- **1.4 · BE — Rutas auth + CSRF.** `register/login/logout/me/csrf/recover` +
  middleware `csrf` y `auth`.
  **Aceptación:** flujo completo por `curl`/REST client; mutaciones sin `x-csrf-token`
  → 403.
- **1.5 · FE — `useAuth` + `apiClient`.** Cliente con CSRF, `ProtectedRoute`.
  *(portar de archery)*
- **1.6 · FE — Pantallas Login / Register / Recover.** Register pide token.
  **Aceptación:** Braian y Mica se registran con su token; quedan logueados; rutas
  protegidas redirigen a login.

---

## ✅ Fase 2 — Catálogos (categorías, subcategorías, tarjetas, miembros) · **COMPLETA** (commit `6f458c1`)

> Base de todo lo demás. Acá vive la **regla estrella**: editar impacta en todo,
> archivar conserva, borrar solo si no se usó.

- **2.1 · SHARED — Schemas + constants.** `CategoryInput`, `SubcategoryInput`,
  `CardInput`; enums `currency`, `paymentMethod`; arrays de seed.
- **2.2 · BE — Modelos + repos** de `categories`, `subcategories`, `cards`, `members`.
- **2.3 · BE — `categoryService` con reglas de borrado.** Hard-delete solo si
  `expenses` y `subcategories` referenciadas = 0; si no → `409 CONFLICT`. Archivar
  siempre. Idem `subcategoryService`, `cardService`.
  **Nota:** este chequeo "¿está en uso?" es el corazón de la consistencia (FUNCTIONAL
  §3). Testearlo bien: crear gasto → intentar borrar categoría → esperar 409.
- **2.4 · BE — Rutas** de categorías/subcategorías/tarjetas/miembros + `GET /catalog`.
- **2.5 · BE — Seed idempotente.** Las ~37 categorías, subcategorías, tarjetas,
  miembros, grupos. `pnpm db:seed`.
  **Aceptación:** correr el seed dos veces no duplica nada.
- **2.6 · FE — `useCatalog`** (TanStack Query) que hidrata todo de `/catalog`.
- **2.7 · FE — Pantalla Catálogos (ABM).** Listar/crear/editar/archivar; botón borrar
  que muestra el `409` como "está en uso, archivala".
  **Aceptación:** se crea una categoría nueva y aparece al cargar un gasto; archivar
  la saca del selector pero no de reportes.

---

## ✅ Fase 3 — Meses (crear, listar, ver) + carryover · **COMPLETA** (commit `d051ce5`)

- **3.1 · SHARED — `MonthInput`** (`yearMonth` formato `YYYY-MM`) + helper de mes.
- **3.2 · BE — Modelo + repo `months`** (único por `yearMonth`).
- **3.3 · BE — `monthService.create` con carryover.** Crea el mes y un `income`
  `type=other` "Sobrante mes anterior" con el `restoManual` del mes previo
  (`source: "carryover"`).
  **Aceptación:** crear `2026-07` genera el ingreso de sobrante con los valores del
  `restoManual` de `2026-06`; editable.
- **3.4 · BE — Rutas meses** (`GET /months`, `POST`, `GET /:ym`, `PATCH /:ym`).
- **3.5 · FE — `useMonths` + `MonthSwitcher`.** Navegar y crear meses.
  **Aceptación:** se navega entre meses; "crear mes" lo agrega y queda seleccionado.

---

## ✅ Fase 4 — Gastos (CRUD multimoneda)  ⭐ · **COMPLETA** (commit `f3e4b86`)

> La pantalla más usada. Acá entran fecha, moneda, subcategoría y tarjeta.

- **4.1 · SHARED — `money.ts`.** `toMinor/fromMinor/formatMoney` (centavos). Con tests.
  **Nota:** probar el clásico `toMinor("1.10")===110` y `formatMoney(123456,"ARS")`.
- **4.2 · SHARED — `ExpenseInput` (Zod).** `amount>0`, `currency` obligatorio,
  `cardId` requerido si `paymentMethod==="credito"`, `yearMonth` coherente con `date`.
- **4.3 · BE — Modelo + repo `expenses`** con los índices de [DATA_MODEL.md](DATA_MODEL.md).
- **4.4 · BE — `expenseService` + rutas.** Crear/listar(con filtros)/editar/borrar;
  validar `yearMonth` derivado de `date` == `:ym`.
  **Aceptación:** alta de gasto ARS y USD; filtros por categoría/tarjeta/persona/
  moneda/texto; editar y borrar funcionan.
- **4.5 · FE — Componentes de gasto.** `AmountInput`, `CategoryPicker`,
  `PaymentMethodSelect`+`CardSelect`, `CurrencyToggle`, `MoneyText`.
- **4.6 · FE — `useExpenses` con optimistic updates.** Invalida `summary` y reportes
  del mes tras mutar.
- **4.7 · FE — Lista de Gastos + FAB + filtros.** `ExpenseRow`, `EmptyState`.
- **4.8 · FE — `ExpenseForm` (alta/edición).**
  **Aceptación:** cargar un gasto en USD con tarjeta Visa aparece al instante en la
  lista y se refleja en el Resumen; editar/borrar también.

---

## ✅ Fase 5 — Ingresos y venta de dólares · **COMPLETA** (commit `03bb5c7`)

- **5.1 · SHARED — `IncomeInput`, `DollarSaleInput` (Zod).**
- **5.2 · BE — Modelos + repos + rutas** `incomes` y `dollarSales` (`price`
  calculado en el server).
  **Aceptación:** cargar sueldos (Braian con USD), otros ingresos y una venta de
  dólares; `price` = `arsObtained/usdAmount` correcto.
- **5.3 · FE — Pantalla Ingresos.** Sueldos por persona + otros ingresos + ventas de
  dólares; todo editable.
  **Aceptación:** los tres bloques se cargan/editan y alimentan el Resumen.

---

## ✅ Fase 6 — Resumen y Resto · **COMPLETA** (commit `d6cdca2`)

- **6.1 · SHARED — `summary.ts` (puro) + tests.** Implementa las fórmulas de
  FUNCTIONAL §7 a partir de arrays.
  **Nota:** test clave — venta de dólares suma a `ingresos.ars` y a `gastos.usd`
  simultáneamente; un gasto en USD resta de `gastos.usd`.
- **6.2 · BE — `summaryService` (aggregations) + `GET /:ym/summary`.** Reusa
  `summary.ts` o valida contra él.
  **Aceptación:** el summary del BE coincide con el cálculo puro para datos de prueba.
- **6.3 · FE — `SummaryCard` + Resto manual editable.** `PATCH /months/:ym`.
  **Aceptación:** Resumen ARS/USD correcto; editar `restoManual` persiste y aparece
  como "Sobrante" al crear el mes siguiente (cierra el loop con 3.3).

---

## ✅ Fase 7 — Reportes y grupos (tablas 🟢) · **COMPLETA — cierra el MVP (fases 1-7)**

- **7.1 · SHARED — `groups.ts` (puro) + `GroupInput` (Zod).** Evalúa selectores →
  match de un gasto.
- **7.2 · BE — Modelo + repo + rutas `groups`** (CRUD de definiciones).
- **7.3 · BE — Reportes.** `by-category`, `by-card`, `by-tag`, `groups`,
  `groups/:id` (aggregations de [DATA_MODEL.md](DATA_MODEL.md)).
  **Aceptación:** con datos de prueba, los totales por categoría/tarjeta/tag y los
  grupos cuadran con la suma manual.
- **7.4 · FE — `useReports`/`useGroups` + Pantalla Reportes.** `CurrencyToggle`,
  `GroupCard`, listas por categoría/tarjeta/tag. ABM de grupos en Catálogos.
  **Aceptación:** se reproducen las tablas 🟢 (Auto, Vivienda, Servicios,
  Suscripciones, Comida) como grupos; crear un grupo nuevo (ej. "Mascotas") funciona
  sin tocar código.

> **Hito MVP:** terminando la Fase 7 la app **iguala la planilla** y cubre las
> mejoras pedidas (categorías ABM, multimoneda, fecha, subcategorías, tablas 🟢).

---

## ✅ Fase 8 — Dashboard y gráficos · **COMPLETA**

- **8.1 · FE — `StatTile` + Home/Dashboard.** KPIs del mes (ingresos, gastos, resto)
  con `MoneyText`.
- **8.2 · FE — `Charts`.** Torta por categoría del mes + barras mes-a-mes.
- **8.3 · BE — Endpoint de serie histórica** (`/reports/trend?from=&to=`) para el
  comparativo mes a mes.
  **Aceptación:** dashboard muestra la distribución del mes y la evolución.

---

## ✅ Fase 9 — Valor agregado y robustez · **9.1-9.3 + 9.6 COMPLETAS** (9.4/9.5 futuro)

- **9.1 · BE+FE — Gastos recurrentes / plantillas.** Marcar gastos como recurrentes
  y precargarlos al crear un mes (`monthService.create` opcional).
- **9.2 · BE+FE — Exportar CSV/Excel** del mes (backup + puente con la planilla).
- **9.3 · BE — Backups de Mongo** programados (ver SECURITY §7).
- **9.4 · FUTURO — Ciclos/resúmenes de tarjeta.** Modelar cierre/vencimiento/pagado
  (la opción que **no** se eligió ahora; reevaluar si se necesita conciliar el
  resumen real).
- **9.5 · FUTURO — Presupuestos por categoría** (objetivo vs real).
- **9.6 · FE — Pulido.** Skeletons, toasts de error, accesibilidad (skills
  `web-design-guidelines` / `frontend-design`), revisión final.

---

## Dependencias entre fases (resumen)

```
0 → 1 → 2 → 3 → 4 → 5 → 6 → 7 → (8, 9)
                    └──────┴── 6 y 7 dependen de 4/5 (necesitan datos)
3.3 (carryover) ↔ 6.3 (restoManual)   # se cierran mutuamente
```

## Testing por capa (resumen)

| Capa | Qué testear | Herramienta |
|---|---|---|
| `@bv/shared` | `money`, `summary`, `groups`, schemas | Vitest (puro) |
| `@bv/api` services | reglas de borrado, carryover, summary, reportes | Vitest + Mongo in-memory (`mongodb-memory-server`) |
| `@bv/web` | componentes con lógica (`ExpenseForm`, `AmountInput`) | Vitest + Testing Library |
| E2E | flujo: login → crear mes → cargar gasto → ver resumen | Playwright |

> **Prioridad de cobertura:** alta en `@bv/shared` (lógica pura, barata de testear) y
> en los services críticos (borrado de catálogos, carryover, summary, grupos).
