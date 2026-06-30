# BV Personal Finances

Web app **mobile-first** para gestionar las finanzas del hogar (Braian + Mica).
Reemplaza la planilla mensual de Excel por una app **editable, multimoneda y con
estadísticas automáticas**.

> **Objetivo del proyecto:** no perder nada de lo que la planilla ya hacía bien
> (categorías fijas, tablas de resumen, separación ARS/USD) y al mismo tiempo
> resolver sus dolores: no se podían crear categorías, no había fecha por gasto,
> no se podían cargar consumos en dólares, y las tablas 🟢 se completaban a mano.

## Stack

| Capa | Tecnología |
|---|---|
| Monorepo | pnpm workspaces + TypeScript (strict) + Biome |
| Frontend (`@bv/web`) | React 18, Vite 6, Tailwind 4, TanStack Query 5, React Router 6, vite-plugin-pwa |
| Backend (`@bv/api`) | Node 20, **Hono**, **MongoDB + Mongoose** |
| Dominio (`@bv/shared`) | Tipos + Zod + reglas puras (sin I/O) |
| Auth | sesión httpOnly (hash de token en DB) + CSRF |
| Deploy | Railway (servicio Node + MongoDB) |
| Diseño | espejado de `bv-easy-archery-battle` (tokens CSS, dark/light, acento configurable) |

> **Nota de stack:** `bv-easy-archery-battle` usa SQLite + better-sqlite3. Acá
> reutilizamos **toda** su arquitectura (capas, auth, monorepo, diseño) pero
> cambiamos el motor de datos a **MongoDB**, como pediste. Lo único que cambia es
> la capa de `repositories` (de SQL a Mongoose); el resto del patrón se mantiene.

## Documentación

Leer en este orden:

1. [docs/FUNCTIONAL.md](docs/FUNCTIONAL.md) — **qué** hace la app: entidades, reglas de negocio, pantallas.
2. [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — **cómo** se estructura: monorepo, capas, despliegue.
3. [docs/DATA_MODEL.md](docs/DATA_MODEL.md) — colecciones MongoDB, índices, schemas Mongoose, cálculos.
4. [docs/API.md](docs/API.md) — endpoints REST, contratos, ejemplos.
5. [docs/DESIGN.md](docs/DESIGN.md) — sistema de diseño reutilizado + componentes propios de finanzas.
6. [docs/SECURITY.md](docs/SECURITY.md) — registro por token, sesión, CSRF, secretos, backups.
7. [docs/ACTION_PLAN.md](docs/ACTION_PLAN.md) — **tareas chicas de FE y BE**, por fases, para construir de a partes.
8. [docs/DEPLOY.md](docs/DEPLOY.md) — **paso a paso para desplegar en Railway** (Mongo Atlas + variables + seed).

## Estado

📐 **Fase de diseño.** Estos documentos son el plano. El código todavía no existe;
el repo solo tiene `LICENSE`. La primera tarea del plan (`SETUP-1`) crea el
scaffolding del monorepo.
