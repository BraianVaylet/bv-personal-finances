# Especificación funcional — BV Personal Finances

Este documento describe **qué** hace la app y **por qué**. Está pensado para que
cualquier dev (o vos mismo dentro de seis meses) entienda el dominio sin haber
visto la planilla original.

---

## 1. Concepto central: el mes

La planilla creaba **una hoja por mes** y la duplicaba al terminar. En la app eso
se modela con la entidad **`Month`** (`yearMonth = "YYYY-MM"`, ej. `2026-06`).

Un mes es el **contenedor** de todo lo del período:

- Gastos (`expenses`)
- Ingresos: sueldos y otros (`incomes`)
- Ventas de dólares (`dollarSales`)
- Resto manual (campo del propio `Month`)
- Notas del mes

> **Decisión clave (fecha por gasto):** además de pertenecer a un mes, **cada
> gasto guarda su fecha completa** (`date`). El `yearMonth` se deriva de la fecha,
> pero se **guarda denormalizado** en el gasto para poder filtrar/sumar un mes sin
> recorrer todo. Esto resuelve el punto "no se guarda la fecha".

### Crear un mes nuevo

Reemplaza el "duplicar hoja y borrar valores". Al crear `2026-07`:

1. Se crea el `Month` vacío.
2. **Carryover automático:** se crea un ingreso tipo `other` ("Sobrante mes
   anterior") con el **`restoManual`** del mes previo (ARS y USD). Editable.
   Esto automatiza lo que antes copiabas a mano.
3. *(Fase 9)* Opcionalmente se copian los **gastos recurrentes** (alquiler,
   servicios, suscripciones) desde plantillas, para no recargarlos cada mes.

### Cerrar un mes

`status: open | closed`. Cerrar es opcional y solo sirve como señal visual + para
"congelar" el `restoManual`. Todo sigue siendo **editable** (los errores al anotar
son comunes — requisito explícito).

---

## 2. Personas del hogar (`members`)

Catálogo chico y fijo sembrado con **Braian** y **Mica**. Se usa en:

- `expenses.paidBy` → quién pagó el gasto (la columna **"Pago"**).
- `incomes.member` → de quién es el sueldo (filas de la tabla **Sueldos**).

> **Por qué un catálogo y no los usuarios de login:** desacopla "persona del
> hogar" de "cuenta que inicia sesión". Hoy coinciden (2 personas = 2 usuarios),
> pero así un cambio de auth no rompe los datos históricos de gastos.

---

## 3. Categorías y subcategorías

### Categorías (`categories`)

Lista editable (la planilla tenía una lista **fija**, ese era un dolor). Campos:
`label`, `emoji`, `color?`, `sort`, `archivedAt`.

Operaciones y **reglas de consistencia** (requisito explícito):

| Acción | Cuándo se permite |
|---|---|
| **Crear** | Siempre. |
| **Editar** (label/emoji/color) | Siempre. El cambio **impacta en todos lados** (los gastos referencian por `id`, no por texto). |
| **Archivar** (`archivedAt`) | Siempre. Deja de aparecer al cargar gastos nuevos, pero **se conserva** en el histórico y en reportes. |
| **Eliminar** (hard delete) | **Solo si nunca se usó** (0 gastos y 0 subcategorías). Si está en uso → 409 y se sugiere archivar. |

> **Teaching note — por qué referenciar por `id` y no por el nombre/emoji:** en la
> planilla la categoría *era* el texto "Agua 💧". Si lo renombrabas, los gastos
> viejos quedaban huérfanos. Guardando un `categoryId`, podés renombrar "Agua 💧"
> a "Servicio de agua" y **todos** los gastos pasados y futuros reflejan el cambio
> sin tocar nada. Esa es la razón de la regla "editar impacta en todos lados".

**Seed inicial** (las categorías actuales de la planilla):
Agua 💧, Alquiler 🏠, Arquería 🏹, Auto 🚘, Braian 🟢, Carnicería 🐔, Celular 📱,
Combustible ⛽️, Comestibles 🍪, Compras 🛍️, Ejercicio 🏋️, Depilación 🦵,
Donaciones 👍, Estudio 📚, Farmacia 💊, Gas 🔥, Globant 💻, Internet 📡,
Inversiones 💰, Luz ⚡, Mica 💜, Michies 🐈, Otros 💸, Panadería 🥐, PedidosYa 🛵,
Peluquería ✂️, Reintegros 💵, Salidas 🍸, SUBE 🚌, Sullair 🚜, Suscripciones 📌,
Tarj. Master 💳, Tarj. Visa 💳, Viajes 🚖, Vacaciones 🏖️, Verdulería 🍅, Viajes ✈️.

> ⚠️ Hay dos "Viajes" (🚖 y ✈️) en la planilla — al sembrar conviene
> diferenciarlas (ej. "Viajes 🚖" = transporte urbano, "Vacaciones/Viajes ✈️").
> Las categorías **"Tarj. Master/Visa 💳"** son redundantes con el nuevo modelo de
> tarjetas (ver §5): se pueden archivar; el gasto en tarjeta se modela con
> `paymentMethod = credito` + `cardId`.

### Subcategorías (`subcategories`)

**Mejora nueva.** Cada categoría puede tener subcategorías (mismas reglas de
archivar/eliminar que las categorías). Resuelven las tablas 🟢 que antes se
cargaban a mano:

- **Suscripciones 📌** → Netflix, CrunchyRoll, HBO Max, Meli+, ARCA, YouTube, Spotify, IA.
- **Auto 🚘** → Seguro, VTV, Patente, Service, Lavado, **Estacionamiento** (faltaba).
- **Alquiler 🏠** → Alquiler, Expensas (antes se anotaban juntos y se separaban a mano).

Así, al cargar el gasto una sola vez (categoría + subcategoría + medio de pago),
las tablas 🟢 se calculan **solas** (ver §8). Adiós a la doble carga.

---

## 4. Gastos (`expenses`) — la tabla principal

Reemplaza la **Tabla de Gastos**. Campos:

| Campo | Equivalente planilla | Notas |
|---|---|---|
| `date` | *(no existía)* | **Nuevo.** Fecha completa del gasto. |
| `categoryId` | Categoría | Referencia (no texto). |
| `subcategoryId?` | *(no existía)* | **Nuevo.** Opcional. |
| `amount` | Monto | Entero en **centavos** (ver Teaching note). |
| `currency` | *(solo ARS)* | **Nuevo.** `ARS` \| `USD`. Multimoneda. |
| `description?` | Detalle | Observación libre. |
| `paidBy` | Pago | `member` (Braian/Mica). |
| `paymentMethod` | Formato | `efectivo`\|`debito`\|`mercadopago`\|`lemon`\|`credito`. |
| `cardId?` | *(implícito)* | **Nuevo.** Tarjeta usada cuando `paymentMethod = credito`. |
| `tag?` | Tag | Subcategoría libre del mes (ver §7). |

> **Teaching note — dinero en centavos (enteros):** los `float` en JS pierden
> precisión (`0.1 + 0.2 !== 0.3`). Guardamos los importes como **enteros en la
> unidad mínima** (centavos). `$1.234,56` → `123456`. Se formatea para mostrar
> dividiendo por 100. Vale para ARS y USD. `@bv/shared` expone helpers
> `toMinor()` / `fromMinor()` / `formatMoney(amount, currency)`.

**Multimoneda (decisión: nativa + columnas separadas):** cada gasto vive en su
moneda. **No** hay conversión automática. Los reportes muestran totales **ARS y
USD por separado**, igual que la planilla mostraba sus dos columnas. Esto cubre
"varios gastos en tarjeta de crédito que son en dólares".

Todos los gastos son **editables y borrables** (son transacciones, no catálogo).

---

## 5. Tarjetas de crédito (`cards`)

**Decisión: medio de pago + reportes** (sin ciclos de resumen por ahora).

- Catálogo `cards` sembrado con **Visa** y **Mastercard** (ampliable, archivable).
- Un gasto en tarjeta = `paymentMethod = credito` + `cardId`.
- Cubre el requisito "anotar gastos en paralelo para tener estadísticas
  aproximadas": el gasto en dólares o pesos se carga **cuando ocurre** (no cuando
  se paga el resumen), con su tarjeta y moneda. La **Tabla 🟢 de Tarjetas** se
  calcula agrupando por `cardId` (ver §8).

> **Por qué no modelamos ciclos/resúmenes ahora:** agrega cierre, vencimiento y
> estado "pagado" → mucho alcance para el MVP. Queda anotado como **Fase 2 futura**
> en [ACTION_PLAN.md](ACTION_PLAN.md). El modelo actual ya da las estadísticas
> aproximadas que la planilla tenía.

---

## 6. Ingresos (`incomes`) y venta de dólares (`dollarSales`)

### Sueldos (tabla **Sueldos**)
`incomes` con `type = salary`: `{ member, amountArs, amountUsd }`.
Braian puede tener `amountUsd > 0` (cobra parte en USD).

### Otros ingresos (tabla **Otros ingresos**)
`incomes` con `type = other`: `{ description, amountArs, amountUsd }`.
Ej.: "Sobrante mes anterior" (carryover automático), reintegros, etc.

### Venta de dólares (tabla **Venta de Dólares**)
`dollarSales`: `{ usdAmount, arsObtained, price }` donde
`price = arsObtained / usdAmount` (precio de venta, **calculado**).

> **Teaching note — cómo se conecta la venta de dólares con el resumen.** La
> planilla trataba la venta así: vendés USD (sale dólares de tu poder) y entran
> pesos. Por eso en el **Resumen** los dólares vendidos aparecían como *gasto USD*
> y los pesos obtenidos como *otro ingreso ARS*. Mantenemos esa lógica, pero
> **automatizada** (ver §7): no hace falta volver a anotar a mano los pesos en
> "Otros ingresos".

---

## 7. Resumen y Resto (tablas **Resumen** y **Resto**)

El **Resumen** se calcula del lado del servidor (nunca confiamos en números del
cliente). Con la decisión multimoneda, tiene columnas **ARS** y **USD**:

```
Ingresos ARS = Σ sueldos.ARS + Σ otrosIngresos.ARS + Σ ventasDólares.arsObtained
Ingresos USD = Σ sueldos.USD + Σ otrosIngresos.USD
Gastos   ARS = Σ gastos[moneda=ARS].monto
Gastos   USD = Σ gastos[moneda=USD].monto + Σ ventasDólares.usdAmount
Resto    ARS = Ingresos ARS − Gastos ARS      (= "Resto Automático" ARS)
Resto    USD = Ingresos USD − Gastos USD      (= "Resto Automático" USD)
```

> **Por qué generaliza bien la planilla:** la planilla solo sabía sumar gastos en
> pesos y "gastaba" dólares únicamente al venderlos. Acá los gastos en USD
> (tarjeta) también restan del USD, así que la columna USD ya no es solo "dólares
> vendidos": es el flujo real de dólares del mes. Es estrictamente más completo.

**Resto (tabla Resto):**
- **Resto Automático** = el del Resumen (calculado).
- **Resto Manual** = `month.restoManualArs` / `restoManualUsd`, cargado a mano al
  final del mes (lo que **realmente** quedó al revisar billeteras/cuentas).
- El `restoManual` de un mes **alimenta** el "Sobrante mes anterior" del siguiente
  (carryover, §1). Esto es exactamente lo que hacían a mano.

---

## 8. Reportes / Estadísticas (tablas 🟢)

**Decisión: subcategorías reales + grupos configurables.** En vez de tablas
hardcodeadas, hay dos mecanismos que, combinados, reproducen y superan las 🟢:

### a) Reportes automáticos (endpoints fijos)
- **Totales por categoría** — suma por `categoryId` (ARS y USD). (= 🟢 Totales por Categoría)
- **Por tarjeta** — suma por `cardId`. (= 🟢 Gastos de Tarjetas de Crédito)
- **Por tag** — suma por `tag` del mes + nota. (= tabla **Filtros**)

### b) Grupos configurables (`groups`)
Un **grupo** es un reporte definido por el usuario: un nombre + una lista de
**selectores**. Cada selector apunta a una `category`, una `subcategory` o un
`tag`. El grupo **suma todos los gastos que matcheen cualquiera de sus
selectores**, dentro del mes elegido, mostrando ARS y USD.

Con esto se arman, **sin tocar código**, todas las tablas 🟢:

| Tabla 🟢 | Grupo (selectores) |
|---|---|
| **Auto** | categorías `Auto` + `Combustible`; o subcategorías `Auto→{Seguro,VTV,Patente,Service,Lavado,Estacionamiento}`. |
| **Vivienda** | subcategorías `Alquiler→{Alquiler, Expensas}`. |
| **Servicios** | categorías `Luz`, `Gas`, `Internet`, `Celular`. |
| **Suscripciones** | subcategorías de `Suscripciones` (Netflix, Spotify, …). |
| **Comida** | categorías `Comestibles`, `Carnicería`, `Panadería`, `Verdulería`, `PedidosYa`, `Compras`(super). |

> **Teaching note — por qué un "motor de grupos" en vez de N tablas fijas:** la
> planilla repetía la misma idea (sumar un subconjunto de gastos) en 6 tablas
> distintas escritas a mano. Un grupo configurable es **una sola** abstracción que
> las cubre todas y permite crear nuevas (ej. "Mascotas", "Salud") sin programar.
> Es el patrón "datos en vez de código": menos mantenimiento, más flexible.

---

## 9. Autenticación y acceso

- Solo **dos usuarios**: Braian y Mica. Registro **bloqueado por token** (un
  secreto que hay que ingresar para poder crear la cuenta) → impide que se
  registren terceros. Detalle en [SECURITY.md](SECURITY.md).
- Los datos de finanzas son **compartidos** (no hay datos privados por usuario):
  ambos ven y editan el mismo hogar. Por eso las colecciones financieras **no**
  llevan `userId` de dueño; sí exigen sesión válida.
- Se registra `createdBy` por auditoría liviana (quién cargó/editó), útil porque
  "los errores al anotar son comunes".

---

## 10. Pantallas (FE, mobile-first)

| Pantalla | Contenido |
|---|---|
| **Login / Register** | Register pide token. Reutiliza flujo de archery. |
| **Home / Mes actual** | Selector de mes (`MonthSwitcher`), tarjetas de Resumen (ARS/USD), accesos rápidos. |
| **Gastos** | Lista del mes con filtros (categoría, tarjeta, persona, moneda, búsqueda). FAB para agregar. Cada fila editable/borrable. |
| **Alta/edición de gasto** | Formulario: fecha, categoría→subcategoría, monto + moneda, medio de pago (+tarjeta), persona, tag, detalle. |
| **Ingresos** | Sueldos + otros ingresos + ventas de dólares del mes. |
| **Resumen** | Resumen ARS/USD + Resto (auto vs manual, editable). |
| **Reportes** | Por categoría, por tarjeta, por tag, y los grupos configurables. Gráficos. |
| **Catálogos** | ABM de categorías, subcategorías, tarjetas, grupos. |
| **Ajustes** | Tema (claro/oscuro), color de acento, cerrar sesión, exportar. |

---

## 11. Mejoras detectadas (más allá de las pedidas)

Las pedidas (categorías ABM, multimoneda, fecha por gasto, suscripciones/tablas
🟢) están cubiertas arriba. Detectadas adicionalmente:

1. **Carryover automático** del `restoManual` → "Sobrante mes anterior" (§1).
2. **Subcategorías** para granularidad sin doble carga (§3).
3. **Gastos recurrentes / plantillas** (alquiler, servicios, suscripciones) para
   precargar un mes nuevo (Fase 9).
4. **Búsqueda y filtros** de gastos (categoría, tarjeta, persona, moneda, texto).
5. **Dashboard con gráficos**: torta por categoría, comparativa mes a mes.
6. **Exportar a CSV/Excel** — backup y puente con la vieja planilla (Fase 9).
7. **Auditoría liviana** (`createdBy`, `updatedAt`) por la edición frecuente.
8. **PWA instalable** (offline-light: cachea assets, app online).
9. **Zona horaria** Argentina al mostrar fechas (guardar epoch UTC).
10. **Presupuestos por categoría** (objetivo mensual vs real) — futuro.
11. **Validación fuerte** (monto > 0, moneda obligatoria, tarjeta requerida si
    `credito`) compartida FE/BE vía Zod.
12. **Backups de MongoDB** programados en Railway (SECURITY.md).
