import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

describe('documentación de la API', () => {
  it('GET /api/openapi.json devuelve la spec con todos los paths', async () => {
    const app = createApp();
    const res = await app.request('/api/openapi.json');
    expect(res.status).toBe(200);
    const spec = (await res.json()) as {
      openapi: string;
      paths: Record<string, unknown>;
      components: { schemas: Record<string, unknown> };
    };
    expect(spec.openapi).toMatch(/^3\./);
    // Endpoints clave presentes (si se borra una ruta, la spec debe acompañar).
    for (const path of [
      '/auth/login',
      '/months',
      '/months/{ym}/expenses',
      '/months/{ym}/summary',
      '/reports/trend',
      '/recurring',
      '/todos',
      '/todos/reorder',
      '/months/{ym}/export.csv',
    ]) {
      expect(spec.paths).toHaveProperty([path]);
    }
    expect(spec.components.schemas).toHaveProperty('Expense');
    expect(spec.components.schemas).toHaveProperty('Error');
  });

  it('GET /api/docs devuelve la página de Swagger UI sin exigir sesión', async () => {
    const app = createApp();
    const res = await app.request('/api/docs');
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toContain('text/html');
    expect(await res.text()).toContain('swagger-ui');
  });
});
