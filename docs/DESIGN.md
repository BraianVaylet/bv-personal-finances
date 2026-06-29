# Diseño — BV Personal Finances

**Se reutiliza el sistema de diseño de `bv-easy-archery-battle`** (que a su vez lo
copia de `bv-cross` / `bv-bow-sight`). No reinventamos: copiamos tokens, tema y
componentes base, y agregamos los componentes propios de finanzas.

## 1. Qué se copia tal cual

Desde `bv-easy-archery-battle/packages/web`:

- **Tokens CSS semánticos** en `:root` (claro) y `[data-theme="dark"]` (oscuro),
  mapeados a Tailwind:
  `--bg, --surface, --surface-2, --border, --fg, --muted, --dim,
   --primary, --primary-strong, --primary-soft, --on-primary, --danger, --ok`.
- **Color de acento configurable** (≥6 acentos), persistido en `localStorage`
  (`bv-accent`); se derivan `--primary-strong/soft/on-primary` con contraste WCAG.
- **Tema claro/oscuro** vía `data-theme` + **script anti-FOUC** inline en
  `index.html` (`public/theme-init.js`).
- **Componentes UI base** (`components/ui/`): `Button`, `Input`, `Textarea`,
  `Select`, `Card`, `Label`, `FieldError`, `FieldHint`, `Modal`, `ConfirmDialog`,
  `SegmentedControl`, `Spinner`, `EmptyState`. Todos con **tokens**, sin colores
  hardcodeados.
- **AppShell** (header compacto + back), `ProtectedRoute`, `ThemeMenu`,
  `InstallButton`.
- **PWA** (vite-plugin-pwa), manifest `standalone` + `portrait`, iconos 192/512 +
  maskable.

> Mantener los mismos nombres de tokens y componentes hace que el código sea
> intercambiable entre los proyectos BV y baja la curva de aprendizaje.

## 2. Principios (heredados)

- **Mobile-first**, one-hand reach: acciones primarias abajo (FAB para "agregar
  gasto"); targets táctiles ≥44px.
- **Dark-first**, light como adaptación. Contraste **WCAG AA** mínimo.
- **Motion con propósito** (feedback/guía), nada decorativo; respetar
  `prefers-reduced-motion`.
- `:focus-visible` siempre; labels asociadas; `inputmode="decimal"` en montos.

## 3. Componentes propios de finanzas (`components/`)

| Componente | Rol |
|---|---|
| **`MonthSwitcher`** | Navegar entre meses (← junio · julio →) + crear mes nuevo. |
| **`MoneyText`** | Muestra un importe con su moneda y signo/color (`formatMoney`). Rojo para gastos, verde (`--ok`) para ingresos/resto positivo. |
| **`CurrencyToggle`** | `SegmentedControl` ARS / USD para los reportes de doble columna. |
| **`CategoryPicker`** | Selector categoría → subcategoría con emoji; busca y permite "crear al vuelo". |
| **`AmountInput`** | Input numérico (`inputmode="decimal"`) que guarda en centavos vía `toMinor`. |
| **`PaymentMethodSelect`** | Medio de pago; revela `CardSelect` cuando es "crédito". |
| **`ExpenseRow`** | Fila de gasto en la lista: emoji + categoría, monto/moneda, persona, tarjeta; swipe/tap → editar/borrar. |
| **`ExpenseForm`** | Alta/edición; usa los anteriores + Zod del `@bv/shared`. |
| **`SummaryCard`** | Tarjeta de Resumen con columnas ARS/USD (Ingresos/Gastos/Resto). |
| **`GroupCard`** | Tarjeta de un grupo 🟢 con su total ARS/USD y desglose. |
| **`StatTile`** | Métrica con label + valor (dashboard). |
| **`Charts`** | Torta por categoría + barras mes a mes (lib liviana, ej. `recharts` o SVG propio). |

## 4. Layout de pantallas (mobile)

- **AppShell** con header (mes actual + menú) y **tab bar inferior**:
  `Resumen · Gastos · Ingresos · Reportes · Ajustes`.
- **Gastos**: lista densa por fecha + `EmptyState` cuando el mes está vacío + **FAB**
  "＋" abajo a la derecha.
- **Resumen**: `SummaryCard` arriba; debajo `restoManual` editable inline.
- **Reportes**: `CurrencyToggle` + lista de `GroupCard` + gráficos.
- **Catálogos**: ABM con `Modal`/`ConfirmDialog` (confirmar archivar; avisar 409 al
  intentar borrar algo en uso).

## 5. Checklist de diseño (antes de cerrar una pantalla)

- [ ] Dark y light correctos (solo tokens, sin hex sueltos).
- [ ] Targets ≥44px; FAB y acciones alcanzables con una mano.
- [ ] Estados: loading (`Spinner`/skeleton), vacío (`EmptyState`), error (toast/alert).
- [ ] Montos con `MoneyText` (formato + color por signo).
- [ ] Optimistic update al guardar/borrar gasto.
- [ ] Revisar con skills **web-design-guidelines** y **frontend-design**.

## 6. PWA / branding

- Manifest `standalone`, `portrait`, `theme_color`/`background_color` por tema.
- Iconos propios (ver `bv-logos`). Nombre corto: "BV Finanzas".
