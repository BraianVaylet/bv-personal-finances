# Seguridad — BV Personal Finances

App privada de un hogar (2 usuarios). Aun así, vive en internet público (Railway),
así que aplican las prácticas de `bv-easy-archery-battle`.

## 1. Registro bloqueado por token  *(requisito explícito)*

Para impedir que terceros se registren, `/auth/register` exige un **token de
registro** además de alias + password.

**Implementación recomendada (simple y suficiente para 2 usuarios):**

- Variable de entorno `REGISTER_TOKENS` = lista de secretos separados por coma
  (ej. uno para Braian, otro para Mica). Se generan con `openssl rand -hex 16`.
- En el alta: si `registerToken` ∉ `REGISTER_TOKENS` → `401 INVALID_TOKEN`.
- **Un token se consume al usarse** (se guarda en `users.usedRegisterToken` y se
  rechaza si ya fue usado) → cada token sirve **una vez**.
- Opcional: además, **cerrar el registro** cuando ya existan 2 usuarios
  (`MAX_USERS=2`) como segunda barrera.

> **Por qué token y no invitación por email:** no hay servidor de mail ni hace
> falta para 2 personas. El token se comparte una vez por un canal privado
> (WhatsApp/en persona) y se quema al usarse.

## 2. Sesión + CSRF  *(reutilizado de archery)*

- **Password hashing:** `argon2id`. Nunca se guarda el password plano.
- **Sesión:** cookie **httpOnly + Secure + SameSite=Lax**; en la DB solo se guarda
  `sha256(token)` (`sessions.tokenHash`). Expira por TTL (índice TTL en Mongo).
- **CSRF:** patrón double-submit; las mutaciones requieren header `x-csrf-token`
  que matchea la cookie CSRF. `GET /auth/csrf` lo provee.
- **Logout** invalida la sesión (borra el doc en `sessions`).
- **Recuperación:** pregunta/respuesta con `argon2id` sobre la respuesta (igual que
  archery), no email.

## 3. Validación e inyección

- **Zod `.strict()`** en todos los inputs (rechaza campos extra). Definiciones en
  `@bv/shared/schemas`, compartidas FE/BE.
- **NoSQL injection:** nunca pasar objetos del cliente directo a queries. Castear
  IDs a `ObjectId` y validar tipos con Zod antes de tocar Mongo. No usar operadores
  del body como filtros.
- **El server recalcula** todo número sensible (totales, `price`, summary). No se
  confía en montos derivados que mande el cliente.

## 4. Cabeceras y transporte

- HTTPS forzado (Railway lo provee). **HSTS** (180 días, solo en prod) en el
  middleware `security`.
- Cabeceras aplicadas: `X-Content-Type-Options`, `Referrer-Policy`,
  `X-Frame-Options`, `Permissions-Policy` (`middleware/security.ts`).
- **CSP pendiente** (deuda consciente): el anti-FOUC de `index.html` es un script
  inline; una CSP estricta requiere hash del script generado por el build. Si se
  agrega, probar que no rompa PWA ni Swagger UI (`/api/docs` usa CDN).
- **Mismo origen** (el BE sirve el FE) → sin CORS abierto. Si se separan repos
  (futuro), CORS con allowlist de la URL del FE.

## 5. Rate limiting

- Limitar `/auth/login`, `/auth/register`, `/auth/recover` (ej. 10/min por IP) para
  frenar fuerza bruta. Middleware `rateLimit` (portar de archery).

## 6. Secretos y configuración

Variables de entorno (`.env.example`, **nunca** commitear `.env`):

```
MONGODB_URI=...
REGISTER_TOKENS=tok1,tok2    # registro
MAX_USERS=2
NODE_ENV=production
```

> `SESSION_SECRET` se eliminó: los tokens de sesión son aleatorios y se guarda
> solo su `sha256` en la DB — no hay nada que firmar. Si existe en Railway, se
> ignora (borrala cuando quieras).

En Railway se cargan como **variables del servicio** (no en el repo).

## 7. Backups (MongoDB)

- Si se usa **Mongo Atlas** free/serverless: snapshots gestionados.
- Si es **plugin de Railway**: programar `mongodump` periódico (cron/Action) a un
  storage externo. Los datos financieros son irreemplazables → backup **antes** de
  cada deploy con migración de datos.
- Exportar a CSV/Excel (Fase 9) sirve también como backup legible por humanos.

## 8. Privacidad

- Datos compartidos entre los 2 usuarios del hogar (por diseño). No hay terceros.
- `createdBy` se guarda para auditoría liviana, no para restringir acceso.
- No enviar datos a servicios externos (analytics, etc.) sin necesidad.
