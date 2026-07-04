# Consumir la API — Swagger, Postman y curl

Tres formas de correr la API sin el frontend. Base local: `http://localhost:8787/api`.
En Railway: `https://<tu-app>.up.railway.app/api`.

## 1. Swagger UI (lo más rápido)

- **UI interactiva:** `GET /api/docs`
- **Spec OpenAPI 3.0:** `GET /api/openapi.json`

"Try it out" funciona directo si ya iniciaste sesión en la app en el mismo
navegador (usa las cookies de la sesión). Para mutaciones: ejecutá primero
`GET /auth/csrf`, copiá el `csrfToken` de la respuesta y pegalo en
**Authorize → csrfToken**.

> La spec se mantiene a mano en `packages/api/src/docs/openapi.ts`. Si agregás
> un endpoint, actualizala ahí.

## 2. Postman

Importá los dos archivos de [docs/postman/](postman/):

1. `bv-personal-finances.postman_collection.json` (colección completa)
2. `bv-personal-finances.postman_environment.json` (variables `baseUrl`, `ym`)

Flujo:

1. **Auth → Login** (editá alias/password). Postman guarda las cookies solo.
2. **Auth → Get CSRF**: el script de test guarda `{{csrfToken}}` automáticamente.
3. Cualquier request de mutación ya manda `x-csrf-token: {{csrfToken}}`.

Para apuntar a Railway: cambiá `baseUrl` en el environment.

## 3. curl

La sesión vive en cookies → usar cookie jar (`-c` guarda, `-b` manda).

```bash
BASE=http://localhost:8787/api   # o https://<tu-app>.up.railway.app/api

# 1) Login: guarda cookies de sesión + CSRF en cookies.txt
curl -c cookies.txt -H "content-type: application/json" \
  -d '{"alias":"braian","password":"tu-password"}' \
  "$BASE/auth/login"

# 2) Token CSRF (para el header de las mutaciones)
CSRF=$(curl -s -b cookies.txt -c cookies.txt "$BASE/auth/csrf" \
  | sed -E 's/.*"csrfToken":"([^"]+)".*/\1/')

# 3) Lecturas: solo cookies
curl -b cookies.txt "$BASE/months"
curl -b cookies.txt "$BASE/months/2026-07/summary"
curl -b cookies.txt "$BASE/months/2026-07/expenses?currency=ARS"

# 4) Mutaciones: cookies + header x-csrf-token
curl -b cookies.txt -H "x-csrf-token: $CSRF" -H "content-type: application/json" \
  -d '{"yearMonth":"2026-08"}' \
  "$BASE/months"

curl -b cookies.txt -H "x-csrf-token: $CSRF" -H "content-type: application/json" \
  -d '{"date":1751558400000,"categoryId":"<ObjectId>","amount":123456,"currency":"ARS","paidBy":"braian","paymentMethod":"efectivo","description":"Cena"}' \
  "$BASE/months/2026-08/expenses"

# 5) Borrar (204 sin body)
curl -b cookies.txt -H "x-csrf-token: $CSRF" -X DELETE "$BASE/expenses/<id>"

# 6) Export CSV
curl -b cookies.txt -o gastos-2026-07.csv "$BASE/months/2026-07/export.csv"

# 7) Logout
curl -b cookies.txt -H "x-csrf-token: $CSRF" -X POST "$BASE/auth/logout"
```

Recordatorios:

- **Importes en centavos** (enteros): `$1.234,56` → `123456`.
- **Meses** en formato `AAAA-MM`.
- Errores siempre con forma `{ "error": { "code", "message", "details?" } }`
  (códigos en [API.md](API.md)).
