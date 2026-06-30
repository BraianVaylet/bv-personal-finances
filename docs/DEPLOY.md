# Despliegue en Railway — paso a paso

La app ya trae todo lo necesario para Railway: [`Dockerfile`](../Dockerfile) (build del FE
+ API en un contenedor) y [`railway.json`](../railway.json) (builder Dockerfile +
healthcheck en `/api/health`). Falta: una base MongoDB, las variables de entorno y
sembrar los catálogos.

> **Resumen del flujo:** GitHub → Railway (build con Docker) → variables de entorno →
> MongoDB (Atlas) → seed → registrar usuarios. ~20 min la primera vez.

---

## 0. Pre-requisitos

- Cuenta en [railway.app](https://railway.app) (login con GitHub).
- El repo en GitHub: `BraianVaylet/bv-personal-finances` (ya configurado como `origin`).
- Tener pusheado lo último:

```bash
git push origin main
```

---

## 1. Base de datos MongoDB (Atlas — recomendado)

Railway también ofrece un plugin de Mongo, pero **Atlas** (gratis, M0) es más estable y
desacopla los datos del contenedor. Pasos:

1. Crear cuenta en [mongodb.com/atlas](https://www.mongodb.com/atlas) → **Create** un
   cluster **M0 Free**.
2. **Database Access** → crear un usuario/clave (anotalos).
3. **Network Access** → **Add IP** → `0.0.0.0/0` (permite la IP dinámica de Railway).
   *(Más estricto: agregar las IPs de Railway, pero cambian; 0.0.0.0/0 con usuario+clave
   fuerte es lo habitual para hobby.)*
4. **Connect → Drivers** → copiar el connection string. Queda así:

```
mongodb+srv://USUARIO:CLAVE@cluster0.xxxxx.mongodb.net/bv_finances?retryWrites=true&w=majority
```

> Importante: agregá el nombre de la base (`/bv_finances`) antes del `?`. Sin eso,
> Mongoose usa `test`.

---

## 2. Crear el proyecto en Railway

1. Railway → **New Project** → **Deploy from GitHub repo** → elegí
   `bv-personal-finances`.
2. Railway detecta el `Dockerfile` (por `railway.json`) y arranca un primer build.
   Va a **fallar/quedar unhealthy** hasta cargar las variables → seguir al paso 3.

---

## 3. Variables de entorno

En el servicio → pestaña **Variables** → agregar:

| Variable | Valor | Notas |
|---|---|---|
| `MONGODB_URI` | `mongodb+srv://…/bv_finances?...` | el string de Atlas del paso 1 |
| `SESSION_SECRET` | (generar) | `openssl rand -hex 32` |
| `REGISTER_TOKENS` | `tok1,tok2` | uno por persona; `openssl rand -hex 16` cada uno |
| `MAX_USERS` | `2` | tope de cuentas |
| `NODE_ENV` | `production` | activa cookies `Secure`, cierra registro sin token |

> **`PORT` no se setea**: Railway la inyecta sola y la app la usa (`env.PORT`). El
> `Dockerfile` ya expone el puerto y el healthcheck pega a `/api/health`.

> `WEB_DIST` y `COOKIE_SECURE` tienen defaults correctos en prod; no hace falta tocarlas.

Al guardar, Railway redeploya. Cuando el deploy quede **verde** (healthcheck OK), la API
y el FE están sirviendo en la URL pública.

---

## 4. Generar la URL pública

Servicio → **Settings → Networking → Generate Domain**. Queda algo como
`bv-personal-finances-production.up.railway.app`. (Opcional: **Custom Domain** con tu
dominio.)

---

## 5. Sembrar catálogos (seed)

La base arranca vacía. Hay que correr el seed **una vez** contra la base de Atlas. Lo más
simple es hacerlo desde tu máquina apuntando a Atlas:

```bash
# PowerShell (Windows) — temporal, solo para este comando:
$env:MONGODB_URI="mongodb+srv://…/bv_finances?..."; pnpm db:seed
```

Salida esperada: `Seed OK → members:2 categories:38 subcategories:16 cards:2 groups:5 paymentMethods:5`.

> Alternativa sin tocar tu máquina: instalar la [CLI de Railway](https://docs.railway.app/guides/cli)
> (`railway login` → `railway link`) y correr `railway run pnpm db:seed`, que usa las
> variables del servicio.

---

## 6. Registrar los usuarios

Abrí la URL → **Crear cuenta**:

- Braian: alias + contraseña + `tok1`.
- Mica: alias + contraseña + `tok2`.

Cada token se consume al usarse y al llegar a `MAX_USERS` el registro se cierra.

---

## 7. Backups

- **Atlas**: snapshots automáticos en el panel (incluso en M0 hay export manual).
- **Export propio**: `MONGODB_URI=… pnpm db:dump` vuelca todo a `backups/*.json`.
- **CSV por mes**: botón de descarga en la pantalla de Gastos.

Hacé un backup **antes** de cualquier cambio de datos importante.

---

## 8. Actualizaciones futuras

Cada `git push origin main` dispara un nuevo build+deploy automático en Railway. Si una
migración cambia datos, corré el backup antes.

---

## Checklist rápido

- [ ] `git push origin main`
- [ ] Cluster Atlas M0 + usuario + Network Access `0.0.0.0/0`
- [ ] `MONGODB_URI` con `/bv_finances`
- [ ] Variables en Railway (`SESSION_SECRET`, `REGISTER_TOKENS`, `MAX_USERS`, `NODE_ENV=production`)
- [ ] Deploy verde (healthcheck `/api/health`)
- [ ] Dominio generado
- [ ] `pnpm db:seed` contra Atlas
- [ ] Registrar Braian y Mica con sus tokens
