import { Hono } from 'hono';
import { openApiSpec } from '../docs/openapi';

// Swagger UI servido desde CDN (sin dependencia nueva ni peso en el bundle).
// La spec no expone secretos: solo formas de request/response ya públicas para
// cualquier usuario logueado. Probar mutaciones requiere sesión + CSRF igual.
const SWAGGER_UI_VERSION = '5.17.14';

const DOCS_HTML = `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>BV Finanzas — API</title>
    <link rel="stylesheet" href="https://unpkg.com/swagger-ui-dist@${SWAGGER_UI_VERSION}/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="https://unpkg.com/swagger-ui-dist@${SWAGGER_UI_VERSION}/swagger-ui-bundle.js"></script>
    <script>
      window.ui = SwaggerUIBundle({
        url: '/api/openapi.json',
        dom_id: '#swagger-ui',
        // Manda cookies en "Try it out" (misma origin): la sesión del navegador sirve.
        requestInterceptor: (req) => { req.credentials = 'include'; return req; },
        persistAuthorization: true,
      });
    </script>
  </body>
</html>`;

/** GET /api/openapi.json (spec) + GET /api/docs (Swagger UI). */
export function docsRoutes() {
  const r = new Hono();
  r.get('/openapi.json', (c) => c.json(openApiSpec));
  r.get('/docs', (c) => c.html(DOCS_HTML));
  return r;
}
