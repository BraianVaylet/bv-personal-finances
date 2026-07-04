// Punto de entrada: conecta Mongo, levanta Hono (API + FE estático).
import 'dotenv/config'; // carga packages/api/.env en local (en prod usa env del host)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { createApp } from './app';
import { connectDb, disconnectDb } from './db/connection';
import { ensureIndexes } from './db/models';
import { env } from './lib/env';

// Versión del package.json (../ desde src/) para el log de arranque.
const { version } = JSON.parse(
  readFileSync(fileURLToPath(new URL('../package.json', import.meta.url)), 'utf-8'),
) as { version: string };

async function main(): Promise<void> {
  await connectDb();
  await ensureIndexes();

  const app = createApp();

  // Sirve los assets del build del FE (en prod copiados a packages/api/public).
  // En dev no existe la carpeta y el FE corre en Vite (proxy /api) — no molesta.
  // Assets con hash (carpeta /assets) se cachean 1 año; el resto (index.html,
  // sw.js, manifest) se revalida siempre para que los deploys lleguen al toque.
  app.use(
    '/*',
    serveStatic({
      root: env.WEB_DIST,
      onFound: (path, c) => {
        const cache = path.includes('/assets/')
          ? 'public, max-age=31536000, immutable'
          : 'no-cache';
        c.header('Cache-Control', cache);
      },
    }),
  );
  // Fallback SPA: cualquier ruta no-API devuelve index.html (React Router).
  app.get(
    '*',
    serveStatic({
      path: `${env.WEB_DIST}/index.html`,
      onFound: (_path, c) => c.header('Cache-Control', 'no-cache'),
    }),
  );

  const server = serve({ fetch: app.fetch, port: env.PORT }, (info) => {
    console.log(
      `@bv/api v${version} escuchando en http://localhost:${info.port} (${env.NODE_ENV})`,
    );
  });

  // Cierre ordenado: Railway manda SIGTERM en cada deploy. Sin esto, los
  // requests en vuelo se cortan y quedan sockets colgados hacia Atlas.
  const FORCE_EXIT_AFTER_MS = 10_000;
  let shuttingDown = false;
  const shutdown = (signal: string): void => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`${signal} recibido: cerrando (deja de aceptar conexiones)…`);
    setTimeout(() => process.exit(1), FORCE_EXIT_AFTER_MS).unref();
    server.close(() => {
      disconnectDb()
        .catch(() => undefined)
        .finally(() => process.exit(0));
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  console.error('No se pudo iniciar la API:', err);
  process.exit(1);
});
