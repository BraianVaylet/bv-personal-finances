// Punto de entrada: conecta Mongo, levanta Hono (API + FE estático).
import 'dotenv/config'; // carga packages/api/.env en local (en prod usa env del host)
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { createApp } from './app';
import { connectDb } from './db/connection';
import { ensureIndexes } from './db/models';
import { env } from './lib/env';

async function main(): Promise<void> {
  await connectDb();
  await ensureIndexes();

  const app = createApp();

  // Sirve los assets del build del FE (en prod copiados a packages/api/public).
  // En dev no existe la carpeta y el FE corre en Vite (proxy /api) — no molesta.
  app.use('/*', serveStatic({ root: env.WEB_DIST }));
  // Fallback SPA: cualquier ruta no-API devuelve index.html (React Router).
  app.get('*', serveStatic({ path: `${env.WEB_DIST}/index.html` }));

  serve({ fetch: app.fetch, port: env.PORT }, (info) => {
    console.log(`@bv/api escuchando en http://localhost:${info.port} (${env.NODE_ENV})`);
  });
}

main().catch((err) => {
  console.error('No se pudo iniciar la API:', err);
  process.exit(1);
});
