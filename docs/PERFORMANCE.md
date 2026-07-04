# Performance — guía y decisiones

Qué hicimos para que la app se sienta rápida, y qué se puede tocar en Railway y
MongoDB Atlas cuando haga falta más. Ordenado por impacto.

## 1. Dónde se pierde el tiempo (modelo mental)

Un pedido típico (`GET /api/months/:ym/summary`) recorre:

```
navegador ──(1)──▶ Railway edge ──▶ API Hono ──(2)──▶ Mongo Atlas ──(2')──▶ API ──(3)──▶ navegador
```

1. **Red usuario → Railway**: depende de la región del servicio y del peso de la
   respuesta (lo bajamos con gzip + ETag + cache de assets).
2. **API → Atlas (ida y vuelta por query)**: es el costo dominante del backend.
   Cada `await` serial suma un round-trip completo. Por eso las queries
   independientes van en `Promise.all` (ver `summaryService.get`).
3. **Render en el cliente**: el bundle inicial define el primer paint. Con
   code-splitting por ruta, Home/Login cargan solo lo suyo; Dashboard baja los
   charts recién cuando entrás.

Regla práctica: antes de optimizar, medí. En Atlas está el Query Profiler; en
Railway, las métricas de CPU/RAM/latencia del servicio.

## 2. Qué ya está aplicado en el código

| Capa | Medida | Dónde |
| --- | --- | --- |
| Web | Code-splitting por ruta (`React.lazy`) | `web/src/App.tsx` |
| Web | Skeletons con la forma del contenido final (sin saltos de layout) | `ui/Skeleton.tsx`, `SummaryCardSkeleton` |
| Web | Cache de react-query: `staleTime 60s`, `gcTime 15min`, catálogo 5min | `lib/queryClient.ts`, `hooks/useCatalog.ts` |
| API | gzip (`hono/compress`) para JSON y estáticos | `api/src/app.ts` |
| API | ETag en `/api/*`: respuestas repetidas → `304` sin body | `api/src/app.ts` |
| API | `Cache-Control: immutable` 1 año para `/assets/*` (nombres con hash); `no-cache` para `index.html`/`sw.js` | `api/src/index.ts` |
| API | Queries independientes en paralelo | `services/summaryService.ts`, `reportService.ts` |
| API | **Cache de sesiones en memoria (TTL 60s)**: sin él, cada request autenticado paga un round-trip a Atlas solo para validar la cookie | `repositories/sessionRepo.ts` |
| API | **Grupos en una sola aggregation (`$facet`)** en vez de una query por grupo | `expenseRepo.sumByGroups` |
| API | **Prod compilado**: `esbuild` → `node dist/index.js` (antes `tsx` transpilaba en cada boot: arranque más lento y más RAM) | `packages/api/package.json`, `Dockerfile` |
| API | Cierre ordenado en SIGTERM (deploys de Railway no cortan requests en vuelo) | `api/src/index.ts` |
| DB | Índices compuestos por `yearMonth` en gastos; `unique` en meses; TTL en sesiones | `db/models/*` |
| DB | Pool acotado: `maxPoolSize 10`, `minPoolSize 1` (socket caliente) | `db/connection.ts` |

## 3. Railway — ideas por impacto

1. **Co-ubicar región con Atlas (lo más importante).** El servicio y el clúster
   tienen que estar en la misma región de la misma nube (p. ej. Railway
   `us-east4` ↔ Atlas GCP `us-east4` o AWS `us-east-1`). Cada query paga ese
   viaje; pasar de ~70 ms inter-región a ~2 ms intra-región multiplica la
   velocidad de todos los endpoints. Desde Argentina, `us-east` suele ser el
   mejor compromiso.
2. **No usar App Sleeping.** Para una app de uso diario, el cold start (proceso
   + reconexión a Atlas) se siente. El costo de mantenerla despierta con
   512 MB–1 GB es bajo.
3. **Compilar la API en el build — HECHO.** `pnpm --filter @bv/api build`
   bundlea con esbuild a `dist/index.js` y prod corre `node dist/index.js`
   (`tsx` queda solo para dev). Menos RAM y boot más rápido en cada
   deploy/restart.
4. **Una réplica sola por ahora.** El rate-limit de auth vive en memoria del
   proceso; con 2+ réplicas cada una tiene su contador. Si algún día escalás
   horizontal, movelo a Mongo/Redis.
5. **CDN adelante (opcional).** Cloudflare gratis delante de Railway cachea
   `/assets/*` en el edge global (ya mandamos `immutable`) y termina TLS más
   cerca del usuario. La API sigue pasando directo.
6. **Healthcheck ya está** (`/api/health` en `railway.json`); Railway hace
   rolling deploy contra eso — cero downtime sin tocar nada.

## 4. MongoDB Atlas — ideas por impacto

1. **Región/nube igual a Railway** (ver arriba). Se elige al crear el clúster;
   migrar después es dump/restore, así que conviene decidirlo temprano.
2. **Tier: M0 (free) alcanza para empezar, pero es compartido**: CPU y RAM
   prestadas, latencia variable, sin backups. Si el p95 se pone lento con datos
   reales, el salto a **Flex (~USD 8–30/mes)** da recursos dedicados y elimina
   el throttling. M10 recién si hay mucho más tráfico.
3. **Performance Advisor + Query Profiler.** Atlas sugiere índices mirando el
   workload real y loguea queries lentas (>100 ms). Revisarlo cada tanto vale
   más que adivinar índices. Los nuestros cubren los accesos actuales
   (`yearMonth` como prefijo en todos los agregados).
4. **Conexiones.** M0 permite 500; con `maxPoolSize 10` estamos lejos del
   límite incluso con deploys solapados. Si aparecen errores de conexión en
   deploys, bajar `healthcheckTimeout` o el pool.
5. **Backups.** M0 no tiene. Ya existe `pnpm db:dump` — programarlo (cron local
   o GitHub Action) hasta que un tier pago dé point-in-time restore.
6. **Seguridad de red.** Railway no tiene IP fija en el plan base, por eso el
   allowlist queda `0.0.0.0/0`; la protección real es el usuario/contraseña
   fuerte de la connection string + TLS. Con Railway Pro se puede fijar IP
   estática y cerrar el allowlist.

## 5. Señales para volver a optimizar

- Home tarda en pintar el resumen → mirar latencia de `/summary` en Railway;
  si es alta, revisar región (§3.1) y tier (§4.2).
- `index-*.js` inicial creciendo (hoy ~90 kB gzip) → revisar imports en
  Home/Login; lo pesado va en páginas lazy.
- Queries lentas en el Profiler → índice faltante o agregación nueva sin
  prefijo `yearMonth`.
