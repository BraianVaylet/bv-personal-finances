// Especificación OpenAPI 3.0 de la API. Escrita a mano (sin deps nuevas) y
// mantenida junto a las rutas: si agregás/cambiás un endpoint, actualizá acá.
// Se sirve en GET /api/openapi.json y se visualiza en GET /api/docs.

const CENTS = { type: 'integer', description: 'Importe en centavos (entero).' };
const EPOCH_MS = { type: 'integer', description: 'Fecha en epoch milliseconds.' };
const YEAR_MONTH = {
  type: 'string',
  pattern: '^\\d{4}-(0[1-9]|1[0-2])$',
  example: '2026-07',
  description: 'Mes en formato AAAA-MM.',
};
const OBJECT_ID = {
  type: 'string',
  example: '665f1c2ab8d1e93a4c000001',
  description: 'ObjectId de MongoDB (24 hex).',
};
const CURRENCY = { type: 'string', enum: ['ARS', 'USD'] };

/** Respuesta de error estándar referenciando el schema Error. */
function errorResponse(description: string) {
  return {
    description,
    content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } },
  };
}

/** Respuesta 200/201 con un body JSON dado. */
function jsonResponse(description: string, schema: Record<string, unknown>) {
  return { description, content: { 'application/json': { schema } } };
}

/** Body JSON requerido. */
function jsonBody(schema: Record<string, unknown>) {
  return { required: true, content: { 'application/json': { schema } } };
}

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });

const ymParam = {
  name: 'ym',
  in: 'path',
  required: true,
  schema: YEAR_MONTH,
};
const idParam = {
  name: 'id',
  in: 'path',
  required: true,
  schema: OBJECT_ID,
};
const includeArchivedParam = {
  name: 'includeArchived',
  in: 'query',
  required: false,
  schema: { type: 'string', enum: ['true', 'false', '1', '0'] },
  description: 'Incluir elementos archivados.',
};

/** Seguridad de lecturas autenticadas (solo cookie de sesión). */
const AUTH = [{ cookieAuth: [] }];
/** Seguridad de mutaciones (cookie + header CSRF). */
const AUTH_CSRF = [{ cookieAuth: [], csrfToken: [] }];

const R401 = errorResponse('No autenticado.');
const R403 = errorResponse('Prohibido / CSRF inválido.');
const R404 = errorResponse('No encontrado.');
const R409 = errorResponse('Conflicto (p. ej. elemento en uso).');
const R422 = errorResponse('Datos inválidos (ver details).');

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'BV Personal Finances API',
    version: '1.2.0',
    description: [
      'API de finanzas personales del hogar (Hono + MongoDB).',
      '',
      '**Autenticación:** cookie de sesión `bv_session` (httpOnly), emitida por `/auth/login` o `/auth/register`.',
      '**CSRF:** toda mutación (POST/PATCH/DELETE) exige el header `x-csrf-token` igual a la cookie `bv_csrf` (double-submit). Obtenelo con `GET /auth/csrf`.',
      '**Importes:** siempre en centavos (enteros). El FE formatea.',
      '',
      'Flujo típico: `POST /auth/login` → `GET /auth/csrf` (guardar `csrfToken`) → operar con el header en cada mutación.',
    ].join('\n'),
  },
  servers: [{ url: '/api', description: 'Mismo origen (Railway o local).' }],
  tags: [
    { name: 'Health', description: 'Estado del servicio.' },
    { name: 'Auth', description: 'Registro, sesión y recuperación.' },
    { name: 'Catálogo', description: 'Categorías, subcategorías, tarjetas, miembros y medios de pago.' },
    { name: 'Meses', description: 'Bucket mensual: crear, cerrar/reabrir, resto manual.' },
    { name: 'Gastos', description: 'Gastos del mes.' },
    { name: 'Ingresos', description: 'Ingresos del mes.' },
    { name: 'Venta de dólares', description: 'Ventas de USD del mes.' },
    { name: 'Resumen y reportes', description: 'Totales, tendencias y grupos.' },
    { name: 'Grupos', description: 'Definiciones de grupos para reportes.' },
    { name: 'Recurrentes', description: 'Gastos recurrentes y su aplicación al mes.' },
    { name: 'Pendientes', description: 'Checklist de tareas (CRUD + reordenamiento).' },
    { name: 'Export', description: 'Exportación CSV.' },
  ],
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Estado del servicio y la conexión a Mongo',
        responses: {
          '200': jsonResponse('OK', {
            type: 'object',
            properties: { ok: { type: 'boolean' }, db: { type: 'string', example: 'connected' } },
          }),
        },
      },
    },

    // ── Auth ──
    '/auth/csrf': {
      get: {
        tags: ['Auth'],
        summary: 'Emite/renueva el token CSRF',
        description: 'Setea la cookie `bv_csrf` y devuelve el mismo valor para usar en `x-csrf-token`.',
        responses: {
          '200': jsonResponse('Token emitido', {
            type: 'object',
            properties: { csrfToken: { type: 'string' } },
          }),
        },
      },
    },
    '/auth/alias-available': {
      get: {
        tags: ['Auth'],
        summary: 'Disponibilidad de un alias',
        parameters: [
          { name: 'alias', in: 'query', required: true, schema: { type: 'string', example: 'braian' } },
        ],
        responses: {
          '200': jsonResponse('Resultado', {
            type: 'object',
            properties: { available: { type: 'boolean' }, valid: { type: 'boolean' } },
          }),
        },
      },
    },
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Registra un usuario (token de un solo uso)',
        requestBody: jsonBody(ref('RegisterInput')),
        responses: {
          '201': jsonResponse('Usuario creado; setea cookies de sesión y CSRF', {
            type: 'object',
            properties: { user: ref('PublicUser') },
          }),
          '401': errorResponse('Token de registro inválido o ya usado.'),
          '403': errorResponse('Registro deshabilitado o cupo de usuarios lleno.'),
          '409': errorResponse('Alias en uso.'),
          '422': R422,
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Inicia sesión',
        requestBody: jsonBody(ref('LoginInput')),
        responses: {
          '200': jsonResponse('Sesión iniciada; setea cookies `bv_session` y `bv_csrf`', {
            type: 'object',
            properties: { user: ref('PublicUser') },
          }),
          '401': errorResponse('Alias o contraseña incorrectos.'),
          '422': R422,
          '429': errorResponse('Cuenta bloqueada temporalmente o rate limit.'),
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Cierra la sesión actual',
        security: AUTH_CSRF,
        responses: { '204': { description: 'Sesión cerrada.' }, '403': R403 },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Usuario autenticado',
        security: AUTH,
        responses: {
          '200': jsonResponse('Usuario', { type: 'object', properties: { user: ref('PublicUser') } }),
          '401': R401,
        },
      },
    },
    '/auth/recovery/{alias}': {
      get: {
        tags: ['Auth'],
        summary: 'Pregunta de recuperación de un alias',
        parameters: [{ name: 'alias', in: 'path', required: true, schema: { type: 'string' } }],
        responses: {
          '200': jsonResponse('Pregunta', { type: 'object', properties: { question: { type: 'string' } } }),
          '404': R404,
        },
      },
    },
    '/auth/recovery': {
      post: {
        tags: ['Auth'],
        summary: 'Responde la pregunta y define nueva contraseña',
        requestBody: jsonBody(ref('RecoveryInput')),
        responses: {
          '200': jsonResponse('Contraseña actualizada; sesiones previas invalidadas', {
            type: 'object',
            properties: { ok: { type: 'boolean' } },
          }),
          '401': errorResponse('Respuesta incorrecta.'),
          '422': R422,
        },
      },
    },

    // ── Catálogo ──
    '/catalog': {
      get: {
        tags: ['Catálogo'],
        summary: 'Catálogo completo (no archivado) para hidratar formularios',
        security: AUTH,
        responses: {
          '200': jsonResponse('Catálogo', {
            type: 'object',
            properties: {
              categories: { type: 'array', items: ref('Category') },
              subcategories: { type: 'array', items: ref('Subcategory') },
              cards: { type: 'array', items: ref('Card') },
              members: { type: 'array', items: ref('Member') },
              paymentMethods: { type: 'array', items: ref('PaymentMethod') },
            },
          }),
          '401': R401,
        },
      },
    },
    '/categories': {
      get: {
        tags: ['Catálogo'],
        summary: 'Lista categorías',
        security: AUTH,
        parameters: [includeArchivedParam],
        responses: {
          '200': jsonResponse('Categorías', {
            type: 'object',
            properties: { categories: { type: 'array', items: ref('Category') } },
          }),
          '401': R401,
        },
      },
      post: {
        tags: ['Catálogo'],
        summary: 'Crea una categoría',
        security: AUTH_CSRF,
        requestBody: jsonBody(ref('CategoryCreateInput')),
        responses: {
          '201': jsonResponse('Creada', { type: 'object', properties: { category: ref('Category') } }),
          '401': R401,
          '403': R403,
          '422': R422,
        },
      },
    },
    '/categories/{id}': {
      patch: {
        tags: ['Catálogo'],
        summary: 'Edita una categoría',
        security: AUTH_CSRF,
        parameters: [idParam],
        requestBody: jsonBody(ref('CategoryUpdateInput')),
        responses: {
          '200': jsonResponse('Editada', { type: 'object', properties: { category: ref('Category') } }),
          '401': R401,
          '403': R403,
          '404': R404,
          '422': R422,
        },
      },
      delete: {
        tags: ['Catálogo'],
        summary: 'Borra una categoría (solo si nunca se usó)',
        security: AUTH_CSRF,
        parameters: [idParam],
        responses: { '204': { description: 'Borrada.' }, '401': R401, '403': R403, '404': R404, '409': R409 },
      },
    },
    '/categories/{id}/archive': {
      post: {
        tags: ['Catálogo'],
        summary: 'Archiva / desarchiva una categoría',
        security: AUTH_CSRF,
        parameters: [idParam],
        requestBody: jsonBody(ref('ArchiveInput')),
        responses: {
          '200': jsonResponse('Actualizada', { type: 'object', properties: { category: ref('Category') } }),
          '401': R401,
          '403': R403,
          '404': R404,
        },
      },
    },
    '/subcategories': {
      get: {
        tags: ['Catálogo'],
        summary: 'Lista subcategorías',
        security: AUTH,
        parameters: [
          { name: 'categoryId', in: 'query', required: false, schema: OBJECT_ID },
          includeArchivedParam,
        ],
        responses: {
          '200': jsonResponse('Subcategorías', {
            type: 'object',
            properties: { subcategories: { type: 'array', items: ref('Subcategory') } },
          }),
          '401': R401,
        },
      },
      post: {
        tags: ['Catálogo'],
        summary: 'Crea una subcategoría',
        security: AUTH_CSRF,
        requestBody: jsonBody(ref('SubcategoryCreateInput')),
        responses: {
          '201': jsonResponse('Creada', {
            type: 'object',
            properties: { subcategory: ref('Subcategory') },
          }),
          '401': R401,
          '403': R403,
          '422': R422,
        },
      },
    },
    '/subcategories/{id}': {
      patch: {
        tags: ['Catálogo'],
        summary: 'Edita una subcategoría',
        security: AUTH_CSRF,
        parameters: [idParam],
        requestBody: jsonBody(ref('SubcategoryUpdateInput')),
        responses: {
          '200': jsonResponse('Editada', {
            type: 'object',
            properties: { subcategory: ref('Subcategory') },
          }),
          '401': R401,
          '403': R403,
          '404': R404,
          '422': R422,
        },
      },
      delete: {
        tags: ['Catálogo'],
        summary: 'Borra una subcategoría (solo si nunca se usó)',
        security: AUTH_CSRF,
        parameters: [idParam],
        responses: { '204': { description: 'Borrada.' }, '401': R401, '403': R403, '404': R404, '409': R409 },
      },
    },
    '/subcategories/{id}/archive': {
      post: {
        tags: ['Catálogo'],
        summary: 'Archiva / desarchiva una subcategoría',
        security: AUTH_CSRF,
        parameters: [idParam],
        requestBody: jsonBody(ref('ArchiveInput')),
        responses: {
          '200': jsonResponse('Actualizada', {
            type: 'object',
            properties: { subcategory: ref('Subcategory') },
          }),
          '401': R401,
          '403': R403,
          '404': R404,
        },
      },
    },
    '/cards': {
      get: {
        tags: ['Catálogo'],
        summary: 'Lista tarjetas',
        security: AUTH,
        parameters: [includeArchivedParam],
        responses: {
          '200': jsonResponse('Tarjetas', {
            type: 'object',
            properties: { cards: { type: 'array', items: ref('Card') } },
          }),
          '401': R401,
        },
      },
      post: {
        tags: ['Catálogo'],
        summary: 'Crea una tarjeta',
        security: AUTH_CSRF,
        requestBody: jsonBody(ref('CardCreateInput')),
        responses: {
          '201': jsonResponse('Creada', { type: 'object', properties: { card: ref('Card') } }),
          '401': R401,
          '403': R403,
          '422': R422,
        },
      },
    },
    '/cards/{id}': {
      patch: {
        tags: ['Catálogo'],
        summary: 'Edita una tarjeta',
        security: AUTH_CSRF,
        parameters: [idParam],
        requestBody: jsonBody(ref('CardUpdateInput')),
        responses: {
          '200': jsonResponse('Editada', { type: 'object', properties: { card: ref('Card') } }),
          '401': R401,
          '403': R403,
          '404': R404,
          '422': R422,
        },
      },
      delete: {
        tags: ['Catálogo'],
        summary: 'Borra una tarjeta (solo si nunca se usó)',
        security: AUTH_CSRF,
        parameters: [idParam],
        responses: { '204': { description: 'Borrada.' }, '401': R401, '403': R403, '404': R404, '409': R409 },
      },
    },
    '/cards/{id}/archive': {
      post: {
        tags: ['Catálogo'],
        summary: 'Archiva / desarchiva una tarjeta',
        security: AUTH_CSRF,
        parameters: [idParam],
        requestBody: jsonBody(ref('ArchiveInput')),
        responses: {
          '200': jsonResponse('Actualizada', { type: 'object', properties: { card: ref('Card') } }),
          '401': R401,
          '403': R403,
          '404': R404,
        },
      },
    },
    '/members': {
      get: {
        tags: ['Catálogo'],
        summary: 'Lista miembros del hogar',
        security: AUTH,
        responses: {
          '200': jsonResponse('Miembros', {
            type: 'object',
            properties: { members: { type: 'array', items: ref('Member') } },
          }),
          '401': R401,
        },
      },
    },
    '/members/{key}': {
      patch: {
        tags: ['Catálogo'],
        summary: 'Edita label/color de un miembro',
        security: AUTH_CSRF,
        parameters: [
          { name: 'key', in: 'path', required: true, schema: { type: 'string', example: 'braian' } },
        ],
        requestBody: jsonBody(ref('MemberUpdateInput')),
        responses: {
          '200': jsonResponse('Editado', { type: 'object', properties: { member: ref('Member') } }),
          '401': R401,
          '403': R403,
          '404': R404,
          '422': R422,
        },
      },
    },
    '/payment-methods': {
      get: {
        tags: ['Catálogo'],
        summary: 'Lista medios de pago',
        security: AUTH,
        parameters: [includeArchivedParam],
        responses: {
          '200': jsonResponse('Medios de pago', {
            type: 'object',
            properties: { paymentMethods: { type: 'array', items: ref('PaymentMethod') } },
          }),
          '401': R401,
        },
      },
      post: {
        tags: ['Catálogo'],
        summary: 'Crea un medio de pago (key derivada del label)',
        security: AUTH_CSRF,
        requestBody: jsonBody(ref('PaymentMethodCreateInput')),
        responses: {
          '201': jsonResponse('Creado', {
            type: 'object',
            properties: { paymentMethod: ref('PaymentMethod') },
          }),
          '401': R401,
          '403': R403,
          '422': R422,
        },
      },
    },
    '/payment-methods/{id}': {
      patch: {
        tags: ['Catálogo'],
        summary: 'Edita un medio de pago',
        security: AUTH_CSRF,
        parameters: [idParam],
        requestBody: jsonBody(ref('PaymentMethodUpdateInput')),
        responses: {
          '200': jsonResponse('Editado', {
            type: 'object',
            properties: { paymentMethod: ref('PaymentMethod') },
          }),
          '401': R401,
          '403': R403,
          '404': R404,
          '422': R422,
        },
      },
      delete: {
        tags: ['Catálogo'],
        summary: 'Borra un medio de pago (solo si nunca se usó)',
        security: AUTH_CSRF,
        parameters: [idParam],
        responses: { '204': { description: 'Borrado.' }, '401': R401, '403': R403, '404': R404, '409': R409 },
      },
    },
    '/payment-methods/{id}/archive': {
      post: {
        tags: ['Catálogo'],
        summary: 'Archiva / desarchiva un medio de pago',
        security: AUTH_CSRF,
        parameters: [idParam],
        requestBody: jsonBody(ref('ArchiveInput')),
        responses: {
          '200': jsonResponse('Actualizado', {
            type: 'object',
            properties: { paymentMethod: ref('PaymentMethod') },
          }),
          '401': R401,
          '403': R403,
          '404': R404,
        },
      },
    },

    // ── Meses ──
    '/months': {
      get: {
        tags: ['Meses'],
        summary: 'Lista meses (desc por yearMonth)',
        security: AUTH,
        responses: {
          '200': jsonResponse('Meses', {
            type: 'object',
            properties: { months: { type: 'array', items: ref('Month') } },
          }),
          '401': R401,
        },
      },
      post: {
        tags: ['Meses'],
        summary: 'Crea un mes (aplica carryover + recurrentes)',
        security: AUTH_CSRF,
        requestBody: jsonBody({
          type: 'object',
          required: ['yearMonth'],
          properties: { yearMonth: YEAR_MONTH },
        }),
        responses: {
          '201': jsonResponse('Creado', { type: 'object', properties: { month: ref('Month') } }),
          '401': R401,
          '403': R403,
          '409': errorResponse('Ese mes ya existe.'),
          '422': R422,
        },
      },
    },
    '/months/{ym}': {
      get: {
        tags: ['Meses'],
        summary: 'Detalle de un mes',
        security: AUTH,
        parameters: [ymParam],
        responses: {
          '200': jsonResponse('Mes', { type: 'object', properties: { month: ref('Month') } }),
          '401': R401,
          '404': R404,
        },
      },
      patch: {
        tags: ['Meses'],
        summary: 'Edita resto manual / estado / nota',
        security: AUTH_CSRF,
        parameters: [ymParam],
        requestBody: jsonBody(ref('MonthUpdateInput')),
        responses: {
          '200': jsonResponse('Editado', { type: 'object', properties: { month: ref('Month') } }),
          '401': R401,
          '403': R403,
          '404': R404,
          '422': R422,
        },
      },
    },

    // ── Gastos ──
    '/months/{ym}/expenses': {
      get: {
        tags: ['Gastos'],
        summary: 'Lista gastos del mes (con filtros)',
        security: AUTH,
        parameters: [
          ymParam,
          { name: 'categoryId', in: 'query', required: false, schema: OBJECT_ID },
          { name: 'subcategoryId', in: 'query', required: false, schema: OBJECT_ID },
          { name: 'cardId', in: 'query', required: false, schema: OBJECT_ID },
          { name: 'paidBy', in: 'query', required: false, schema: { type: 'string' } },
          { name: 'currency', in: 'query', required: false, schema: CURRENCY },
          { name: 'paymentMethod', in: 'query', required: false, schema: { type: 'string' } },
          { name: 'tag', in: 'query', required: false, schema: { type: 'string' } },
          {
            name: 'q',
            in: 'query',
            required: false,
            schema: { type: 'string' },
            description: 'Búsqueda de texto en description.',
          },
        ],
        responses: {
          '200': jsonResponse('Gastos', {
            type: 'object',
            properties: { expenses: { type: 'array', items: ref('Expense') } },
          }),
          '401': R401,
          '422': R422,
        },
      },
      post: {
        tags: ['Gastos'],
        summary: 'Crea un gasto en el mes',
        security: AUTH_CSRF,
        parameters: [ymParam],
        requestBody: jsonBody(ref('ExpenseCreateInput')),
        responses: {
          '201': jsonResponse('Creado', { type: 'object', properties: { expense: ref('Expense') } }),
          '401': R401,
          '403': errorResponse('CSRF inválido o mes cerrado.'),
          '404': errorResponse('El mes no existe todavía.'),
          '422': R422,
        },
      },
    },
    '/expenses/{id}': {
      patch: {
        tags: ['Gastos'],
        summary: 'Edita un gasto',
        security: AUTH_CSRF,
        parameters: [idParam],
        requestBody: jsonBody(ref('ExpenseUpdateInput')),
        responses: {
          '200': jsonResponse('Editado', { type: 'object', properties: { expense: ref('Expense') } }),
          '401': R401,
          '403': errorResponse('CSRF inválido o mes cerrado.'),
          '404': R404,
          '422': R422,
        },
      },
      delete: {
        tags: ['Gastos'],
        summary: 'Borra un gasto',
        security: AUTH_CSRF,
        parameters: [idParam],
        responses: {
          '204': { description: 'Borrado.' },
          '401': R401,
          '403': errorResponse('CSRF inválido o mes cerrado.'),
          '404': R404,
        },
      },
    },

    // ── Ingresos ──
    '/months/{ym}/incomes': {
      get: {
        tags: ['Ingresos'],
        summary: 'Lista ingresos del mes',
        security: AUTH,
        parameters: [
          ymParam,
          { name: 'type', in: 'query', required: false, schema: { type: 'string', enum: ['salary', 'other'] } },
        ],
        responses: {
          '200': jsonResponse('Ingresos', {
            type: 'object',
            properties: { incomes: { type: 'array', items: ref('Income') } },
          }),
          '401': R401,
          '422': R422,
        },
      },
      post: {
        tags: ['Ingresos'],
        summary: 'Crea un ingreso en el mes',
        security: AUTH_CSRF,
        parameters: [ymParam],
        requestBody: jsonBody(ref('IncomeCreateInput')),
        responses: {
          '201': jsonResponse('Creado', { type: 'object', properties: { income: ref('Income') } }),
          '401': R401,
          '403': R403,
          '404': R404,
          '422': R422,
        },
      },
    },
    '/incomes/{id}': {
      patch: {
        tags: ['Ingresos'],
        summary: 'Edita un ingreso',
        security: AUTH_CSRF,
        parameters: [idParam],
        requestBody: jsonBody(ref('IncomeUpdateInput')),
        responses: {
          '200': jsonResponse('Editado', { type: 'object', properties: { income: ref('Income') } }),
          '401': R401,
          '403': R403,
          '404': R404,
          '422': R422,
        },
      },
      delete: {
        tags: ['Ingresos'],
        summary: 'Borra un ingreso',
        security: AUTH_CSRF,
        parameters: [idParam],
        responses: { '204': { description: 'Borrado.' }, '401': R401, '403': R403, '404': R404 },
      },
    },

    // ── Venta de dólares ──
    '/months/{ym}/dollar-sales': {
      get: {
        tags: ['Venta de dólares'],
        summary: 'Lista ventas de USD del mes',
        security: AUTH,
        parameters: [ymParam],
        responses: {
          '200': jsonResponse('Ventas', {
            type: 'object',
            properties: { dollarSales: { type: 'array', items: ref('DollarSale') } },
          }),
          '401': R401,
          '422': R422,
        },
      },
      post: {
        tags: ['Venta de dólares'],
        summary: 'Registra una venta (price lo calcula el server)',
        security: AUTH_CSRF,
        parameters: [ymParam],
        requestBody: jsonBody(ref('DollarSaleCreateInput')),
        responses: {
          '201': jsonResponse('Creada', {
            type: 'object',
            properties: { dollarSale: ref('DollarSale') },
          }),
          '401': R401,
          '403': R403,
          '404': R404,
          '422': R422,
        },
      },
    },
    '/dollar-sales/{id}': {
      patch: {
        tags: ['Venta de dólares'],
        summary: 'Edita una venta',
        security: AUTH_CSRF,
        parameters: [idParam],
        requestBody: jsonBody(ref('DollarSaleUpdateInput')),
        responses: {
          '200': jsonResponse('Editada', {
            type: 'object',
            properties: { dollarSale: ref('DollarSale') },
          }),
          '401': R401,
          '403': R403,
          '404': R404,
          '422': R422,
        },
      },
      delete: {
        tags: ['Venta de dólares'],
        summary: 'Borra una venta',
        security: AUTH_CSRF,
        parameters: [idParam],
        responses: { '204': { description: 'Borrada.' }, '401': R401, '403': R403, '404': R404 },
      },
    },

    // ── Resumen y reportes ──
    '/months/{ym}/summary': {
      get: {
        tags: ['Resumen y reportes'],
        summary: 'Resumen del mes (ingresos, gastos, tarjeta, restos)',
        security: AUTH,
        parameters: [ymParam],
        responses: {
          '200': jsonResponse('Resumen', { type: 'object', properties: { summary: ref('Summary') } }),
          '401': R401,
          '404': R404,
        },
      },
    },
    '/months/{ym}/by-category': {
      get: {
        tags: ['Resumen y reportes'],
        summary: 'Totales por categoría',
        security: AUTH,
        parameters: [ymParam],
        responses: {
          '200': jsonResponse('Totales', {
            type: 'object',
            properties: { totals: { type: 'array', items: ref('CategoryTotal') } },
          }),
          '401': R401,
        },
      },
    },
    '/months/{ym}/by-card': {
      get: {
        tags: ['Resumen y reportes'],
        summary: 'Totales por tarjeta',
        security: AUTH,
        parameters: [ymParam],
        responses: {
          '200': jsonResponse('Totales', {
            type: 'object',
            properties: { totals: { type: 'array', items: ref('CardTotal') } },
          }),
          '401': R401,
        },
      },
    },
    '/months/{ym}/by-tag': {
      get: {
        tags: ['Resumen y reportes'],
        summary: 'Totales por tag',
        security: AUTH,
        parameters: [ymParam],
        responses: {
          '200': jsonResponse('Totales', {
            type: 'object',
            properties: { totals: { type: 'array', items: ref('TagTotal') } },
          }),
          '401': R401,
        },
      },
    },
    '/months/{ym}/groups': {
      get: {
        tags: ['Resumen y reportes'],
        summary: 'Todos los grupos evaluados para el mes',
        security: AUTH,
        parameters: [ymParam],
        responses: {
          '200': jsonResponse('Grupos', {
            type: 'object',
            properties: { groups: { type: 'array', items: ref('GroupTotal') } },
          }),
          '401': R401,
        },
      },
    },
    '/months/{ym}/groups/{id}': {
      get: {
        tags: ['Resumen y reportes'],
        summary: 'Un grupo evaluado para el mes',
        security: AUTH,
        parameters: [ymParam, idParam],
        responses: {
          '200': jsonResponse('Grupo', { type: 'object', properties: { group: ref('GroupTotal') } }),
          '401': R401,
          '404': R404,
        },
      },
    },
    '/reports/trend': {
      get: {
        tags: ['Resumen y reportes'],
        summary: 'Serie histórica de ingresos/gastos/resto (máx 36 meses)',
        security: AUTH,
        parameters: [
          {
            name: 'from',
            in: 'query',
            required: false,
            schema: YEAR_MONTH,
            description: 'Default: 5 meses antes de `to`.',
          },
          { name: 'to', in: 'query', required: false, schema: YEAR_MONTH, description: 'Default: mes actual.' },
        ],
        responses: {
          '200': jsonResponse('Serie', {
            type: 'object',
            properties: { trend: { type: 'array', items: ref('TrendPoint') } },
          }),
          '401': R401,
          '422': R422,
        },
      },
    },

    // ── Grupos (definiciones) ──
    '/groups': {
      get: {
        tags: ['Grupos'],
        summary: 'Lista definiciones de grupos',
        security: AUTH,
        responses: {
          '200': jsonResponse('Grupos', {
            type: 'object',
            properties: { groups: { type: 'array', items: ref('Group') } },
          }),
          '401': R401,
        },
      },
      post: {
        tags: ['Grupos'],
        summary: 'Crea un grupo',
        security: AUTH_CSRF,
        requestBody: jsonBody(ref('GroupCreateInput')),
        responses: {
          '201': jsonResponse('Creado', { type: 'object', properties: { group: ref('Group') } }),
          '401': R401,
          '403': R403,
          '422': R422,
        },
      },
    },
    '/groups/{id}': {
      patch: {
        tags: ['Grupos'],
        summary: 'Edita un grupo',
        security: AUTH_CSRF,
        parameters: [idParam],
        requestBody: jsonBody(ref('GroupUpdateInput')),
        responses: {
          '200': jsonResponse('Editado', { type: 'object', properties: { group: ref('Group') } }),
          '401': R401,
          '403': R403,
          '404': R404,
          '422': R422,
        },
      },
      delete: {
        tags: ['Grupos'],
        summary: 'Borra un grupo (no toca gastos)',
        security: AUTH_CSRF,
        parameters: [idParam],
        responses: { '204': { description: 'Borrado.' }, '401': R401, '403': R403, '404': R404 },
      },
    },

    // ── Recurrentes ──
    '/recurring': {
      get: {
        tags: ['Recurrentes'],
        summary: 'Lista gastos recurrentes',
        security: AUTH,
        responses: {
          '200': jsonResponse('Recurrentes', {
            type: 'object',
            properties: { recurring: { type: 'array', items: ref('RecurringExpense') } },
          }),
          '401': R401,
        },
      },
      post: {
        tags: ['Recurrentes'],
        summary: 'Crea un recurrente',
        security: AUTH_CSRF,
        requestBody: jsonBody(ref('RecurringCreateInput')),
        responses: {
          '201': jsonResponse('Creado', {
            type: 'object',
            properties: { recurring: ref('RecurringExpense') },
          }),
          '401': R401,
          '403': R403,
          '422': R422,
        },
      },
    },
    '/recurring/{id}': {
      patch: {
        tags: ['Recurrentes'],
        summary: 'Edita un recurrente',
        security: AUTH_CSRF,
        parameters: [idParam],
        requestBody: jsonBody(ref('RecurringUpdateInput')),
        responses: {
          '200': jsonResponse('Editado', {
            type: 'object',
            properties: { recurring: ref('RecurringExpense') },
          }),
          '401': R401,
          '403': R403,
          '404': R404,
          '422': R422,
        },
      },
      delete: {
        tags: ['Recurrentes'],
        summary: 'Borra un recurrente',
        security: AUTH_CSRF,
        parameters: [idParam],
        responses: { '204': { description: 'Borrado.' }, '401': R401, '403': R403, '404': R404 },
      },
    },
    '/months/{ym}/apply-recurring': {
      post: {
        tags: ['Recurrentes'],
        summary: 'Aplica los recurrentes activos al mes (manual, evita duplicados)',
        security: AUTH_CSRF,
        parameters: [ymParam],
        responses: {
          '200': jsonResponse('Cantidad de gastos creados', {
            type: 'object',
            properties: { created: { type: 'integer' } },
          }),
          '401': R401,
          '403': R403,
          '404': R404,
        },
      },
    },

    // ── Pendientes ──
    '/todos': {
      get: {
        tags: ['Pendientes'],
        summary: 'Lista los pendientes en su orden manual',
        security: AUTH,
        responses: {
          '200': jsonResponse('Pendientes', {
            type: 'object',
            properties: { todos: { type: 'array', items: ref('Todo') } },
          }),
          '401': R401,
        },
      },
      post: {
        tags: ['Pendientes'],
        summary: 'Crea un pendiente (se agrega al final)',
        security: AUTH_CSRF,
        requestBody: jsonBody(ref('TodoCreateInput')),
        responses: {
          '201': jsonResponse('Creado', { type: 'object', properties: { todo: ref('Todo') } }),
          '401': R401,
          '403': R403,
          '422': R422,
        },
      },
    },
    '/todos/reorder': {
      post: {
        tags: ['Pendientes'],
        summary: 'Reordena el checklist (ids completos en el orden deseado)',
        security: AUTH_CSRF,
        requestBody: jsonBody(ref('TodoReorderInput')),
        responses: {
          '200': jsonResponse('Lista reordenada', {
            type: 'object',
            properties: { todos: { type: 'array', items: ref('Todo') } },
          }),
          '401': R401,
          '403': R403,
          '422': R422,
        },
      },
    },
    '/todos/{id}': {
      patch: {
        tags: ['Pendientes'],
        summary: 'Edita un pendiente (título, notas o tildarlo)',
        security: AUTH_CSRF,
        parameters: [idParam],
        requestBody: jsonBody(ref('TodoUpdateInput')),
        responses: {
          '200': jsonResponse('Editado', { type: 'object', properties: { todo: ref('Todo') } }),
          '401': R401,
          '403': R403,
          '404': R404,
          '422': R422,
        },
      },
      delete: {
        tags: ['Pendientes'],
        summary: 'Borra un pendiente',
        security: AUTH_CSRF,
        parameters: [idParam],
        responses: { '204': { description: 'Borrado.' }, '401': R401, '403': R403, '404': R404 },
      },
    },

    // ── Export ──
    '/months/{ym}/export.csv': {
      get: {
        tags: ['Export'],
        summary: 'Exporta los gastos del mes como CSV (UTF-8 con BOM)',
        security: AUTH,
        parameters: [ymParam],
        responses: {
          '200': {
            description: 'CSV',
            content: { 'text/csv': { schema: { type: 'string' } } },
          },
          '401': R401,
        },
      },
    },
  },

  components: {
    securitySchemes: {
      cookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'bv_session',
        description: 'Cookie httpOnly emitida por /auth/login o /auth/register.',
      },
      csrfToken: {
        type: 'apiKey',
        in: 'header',
        name: 'x-csrf-token',
        description: 'Igual al valor de la cookie bv_csrf. Obtener con GET /auth/csrf.',
      },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              code: {
                type: 'string',
                enum: [
                  'UNAUTHENTICATED',
                  'FORBIDDEN',
                  'NOT_FOUND',
                  'CONFLICT',
                  'VALIDATION',
                  'INVALID_TOKEN',
                  'RATE_LIMITED',
                  'INTERNAL',
                ],
              },
              message: { type: 'string' },
              details: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: { path: { type: 'string' }, message: { type: 'string' } },
                },
              },
            },
          },
        },
      },
      PublicUser: {
        type: 'object',
        properties: { id: OBJECT_ID, alias: { type: 'string', example: 'braian' } },
      },
      RegisterInput: {
        type: 'object',
        required: ['alias', 'password'],
        properties: {
          alias: { type: 'string', minLength: 3, maxLength: 20, pattern: '^[a-zA-Z0-9_]+$' },
          password: { type: 'string', minLength: 8, maxLength: 100 },
          registerToken: { type: 'string', description: 'Obligatorio si hay tokens configurados.' },
          recoveryQuestion: { type: 'string', minLength: 3, maxLength: 120 },
          recoveryAnswer: { type: 'string', minLength: 1, maxLength: 120 },
        },
      },
      LoginInput: {
        type: 'object',
        required: ['alias', 'password'],
        properties: { alias: { type: 'string' }, password: { type: 'string' } },
      },
      RecoveryInput: {
        type: 'object',
        required: ['alias', 'answer', 'newPassword'],
        properties: {
          alias: { type: 'string' },
          answer: { type: 'string' },
          newPassword: { type: 'string', minLength: 8, maxLength: 100 },
        },
      },
      MoneyPair: { type: 'object', properties: { ars: CENTS, usd: CENTS } },
      Summary: {
        type: 'object',
        properties: {
          ingresos: ref('MoneyPair'),
          gastos: { ...ref('MoneyPair'), description: 'Gastos del mes SIN tarjeta de crédito.' },
          tarjeta: { ...ref('MoneyPair'), description: 'Gastos con tarjeta (se pagan el mes siguiente).' },
          restoAuto: ref('MoneyPair'),
          restoManual: ref('MoneyPair'),
        },
      },
      Month: {
        type: 'object',
        properties: {
          yearMonth: YEAR_MONTH,
          status: { type: 'string', enum: ['open', 'closed'] },
          restoManualArs: CENTS,
          restoManualUsd: CENTS,
          note: { type: 'string', nullable: true },
          closedAt: { ...EPOCH_MS, nullable: true },
          createdAt: EPOCH_MS,
        },
      },
      MonthUpdateInput: {
        type: 'object',
        properties: {
          restoManualArs: CENTS,
          restoManualUsd: CENTS,
          status: { type: 'string', enum: ['open', 'closed'] },
          note: { type: 'string', maxLength: 500 },
        },
      },
      Expense: {
        type: 'object',
        properties: {
          id: OBJECT_ID,
          yearMonth: YEAR_MONTH,
          date: EPOCH_MS,
          categoryId: OBJECT_ID,
          subcategoryId: { ...OBJECT_ID, nullable: true },
          amount: CENTS,
          currency: CURRENCY,
          description: { type: 'string', nullable: true },
          paidBy: { type: 'string', description: 'Key del miembro.', example: 'braian' },
          paymentMethod: { type: 'string', example: 'credito' },
          cardId: { ...OBJECT_ID, nullable: true },
          tag: { type: 'string', nullable: true },
        },
      },
      ExpenseCreateInput: {
        type: 'object',
        required: ['date', 'categoryId', 'amount', 'currency', 'paidBy', 'paymentMethod'],
        properties: {
          date: EPOCH_MS,
          categoryId: OBJECT_ID,
          subcategoryId: OBJECT_ID,
          amount: { ...CENTS, minimum: 1 },
          currency: CURRENCY,
          description: { type: 'string', maxLength: 200 },
          paidBy: { type: 'string' },
          paymentMethod: { type: 'string' },
          cardId: OBJECT_ID,
          tag: { type: 'string', maxLength: 40, pattern: '^\\S*$' },
        },
      },
      ExpenseUpdateInput: {
        type: 'object',
        description: 'Todo opcional; null limpia el campo (subcategoryId, description, cardId, tag).',
        properties: {
          date: EPOCH_MS,
          categoryId: OBJECT_ID,
          subcategoryId: { ...OBJECT_ID, nullable: true },
          amount: { ...CENTS, minimum: 1 },
          currency: CURRENCY,
          description: { type: 'string', maxLength: 200, nullable: true },
          paidBy: { type: 'string' },
          paymentMethod: { type: 'string' },
          cardId: { ...OBJECT_ID, nullable: true },
          tag: { type: 'string', maxLength: 40, nullable: true },
        },
      },
      Income: {
        type: 'object',
        properties: {
          id: OBJECT_ID,
          yearMonth: YEAR_MONTH,
          type: { type: 'string', enum: ['salary', 'other'] },
          member: { type: 'string', nullable: true },
          description: { type: 'string', nullable: true },
          amountArs: CENTS,
          amountUsd: CENTS,
          source: { type: 'string', nullable: true, example: 'carryover' },
        },
      },
      IncomeCreateInput: {
        type: 'object',
        required: ['type'],
        description: 'salary exige member; other exige description; al menos un monto > 0.',
        properties: {
          type: { type: 'string', enum: ['salary', 'other'] },
          member: { type: 'string' },
          description: { type: 'string', maxLength: 200 },
          amountArs: { ...CENTS, default: 0 },
          amountUsd: { ...CENTS, default: 0 },
        },
      },
      IncomeUpdateInput: {
        type: 'object',
        properties: {
          member: { type: 'string' },
          description: { type: 'string', maxLength: 200, nullable: true },
          amountArs: CENTS,
          amountUsd: CENTS,
        },
      },
      DollarSale: {
        type: 'object',
        properties: {
          id: OBJECT_ID,
          yearMonth: YEAR_MONTH,
          date: EPOCH_MS,
          usdAmount: CENTS,
          arsObtained: CENTS,
          price: { type: 'number', description: 'ARS por USD (calculado por el server).' },
          note: { type: 'string', nullable: true },
        },
      },
      DollarSaleCreateInput: {
        type: 'object',
        required: ['date', 'usdAmount', 'arsObtained'],
        properties: {
          date: EPOCH_MS,
          usdAmount: { ...CENTS, minimum: 1 },
          arsObtained: { ...CENTS, minimum: 1 },
          note: { type: 'string', maxLength: 200 },
        },
      },
      DollarSaleUpdateInput: {
        type: 'object',
        properties: {
          date: EPOCH_MS,
          usdAmount: { ...CENTS, minimum: 1 },
          arsObtained: { ...CENTS, minimum: 1 },
          note: { type: 'string', maxLength: 200, nullable: true },
        },
      },
      Category: {
        type: 'object',
        properties: {
          id: OBJECT_ID,
          label: { type: 'string' },
          emoji: { type: 'string', nullable: true },
          color: { type: 'string', nullable: true, example: '#C96442' },
          sort: { type: 'integer' },
          archivedAt: { ...EPOCH_MS, nullable: true },
        },
      },
      CategoryCreateInput: {
        type: 'object',
        required: ['label'],
        properties: {
          label: { type: 'string', maxLength: 40 },
          emoji: { type: 'string', maxLength: 8 },
          color: { type: 'string', pattern: '^#[0-9a-fA-F]{6}$' },
        },
      },
      CategoryUpdateInput: {
        type: 'object',
        properties: {
          label: { type: 'string', maxLength: 40 },
          emoji: { type: 'string', maxLength: 8 },
          color: { type: 'string', pattern: '^#[0-9a-fA-F]{6}$' },
        },
      },
      Subcategory: {
        type: 'object',
        properties: {
          id: OBJECT_ID,
          categoryId: OBJECT_ID,
          label: { type: 'string' },
          emoji: { type: 'string', nullable: true },
          sort: { type: 'integer' },
          archivedAt: { ...EPOCH_MS, nullable: true },
        },
      },
      SubcategoryCreateInput: {
        type: 'object',
        required: ['categoryId', 'label'],
        properties: {
          categoryId: OBJECT_ID,
          label: { type: 'string', maxLength: 40 },
          emoji: { type: 'string', maxLength: 8 },
        },
      },
      SubcategoryUpdateInput: {
        type: 'object',
        properties: { label: { type: 'string', maxLength: 40 }, emoji: { type: 'string', maxLength: 8 } },
      },
      Card: {
        type: 'object',
        properties: {
          id: OBJECT_ID,
          label: { type: 'string' },
          brand: { type: 'string', nullable: true, example: 'Visa' },
          sort: { type: 'integer' },
          archivedAt: { ...EPOCH_MS, nullable: true },
        },
      },
      CardCreateInput: {
        type: 'object',
        required: ['label'],
        properties: { label: { type: 'string', maxLength: 40 }, brand: { type: 'string', maxLength: 20 } },
      },
      CardUpdateInput: {
        type: 'object',
        properties: { label: { type: 'string', maxLength: 40 }, brand: { type: 'string', maxLength: 20 } },
      },
      Member: {
        type: 'object',
        properties: {
          id: OBJECT_ID,
          key: { type: 'string', example: 'braian' },
          label: { type: 'string' },
          color: { type: 'string', nullable: true },
          sort: { type: 'integer' },
          archivedAt: { ...EPOCH_MS, nullable: true },
        },
      },
      MemberUpdateInput: {
        type: 'object',
        properties: {
          label: { type: 'string', maxLength: 40 },
          color: { type: 'string', pattern: '^#[0-9a-fA-F]{6}$' },
        },
      },
      PaymentMethod: {
        type: 'object',
        properties: {
          id: OBJECT_ID,
          key: { type: 'string', example: 'credito' },
          label: { type: 'string' },
          emoji: { type: 'string', nullable: true },
          requiresCard: { type: 'boolean' },
          sort: { type: 'integer' },
          archivedAt: { ...EPOCH_MS, nullable: true },
        },
      },
      PaymentMethodCreateInput: {
        type: 'object',
        required: ['label'],
        properties: {
          label: { type: 'string', maxLength: 40 },
          emoji: { type: 'string', maxLength: 8 },
          requiresCard: { type: 'boolean', default: false },
        },
      },
      PaymentMethodUpdateInput: {
        type: 'object',
        properties: {
          label: { type: 'string', maxLength: 40 },
          emoji: { type: 'string', maxLength: 8 },
          requiresCard: { type: 'boolean' },
        },
      },
      ArchiveInput: {
        type: 'object',
        required: ['archived'],
        properties: { archived: { type: 'boolean' } },
      },
      GroupSelector: {
        type: 'object',
        required: ['type'],
        description: 'type=tag usa value; category/subcategory usan refId.',
        properties: {
          type: { type: 'string', enum: ['category', 'subcategory', 'tag'] },
          refId: { ...OBJECT_ID, nullable: true },
          value: { type: 'string', nullable: true, example: 'vacaciones-bariloche' },
        },
      },
      Group: {
        type: 'object',
        properties: {
          id: OBJECT_ID,
          name: { type: 'string' },
          emoji: { type: 'string', nullable: true },
          selectors: { type: 'array', items: ref('GroupSelector') },
          sort: { type: 'integer' },
        },
      },
      GroupCreateInput: {
        type: 'object',
        required: ['name', 'selectors'],
        properties: {
          name: { type: 'string', maxLength: 40 },
          emoji: { type: 'string', maxLength: 8 },
          selectors: { type: 'array', minItems: 1, items: ref('GroupSelector') },
        },
      },
      GroupUpdateInput: {
        type: 'object',
        properties: {
          name: { type: 'string', maxLength: 40 },
          emoji: { type: 'string', maxLength: 8 },
          selectors: { type: 'array', minItems: 1, items: ref('GroupSelector') },
        },
      },
      GroupTotal: {
        type: 'object',
        properties: {
          id: OBJECT_ID,
          name: { type: 'string' },
          emoji: { type: 'string', nullable: true },
          ars: CENTS,
          usd: CENTS,
        },
      },
      CategoryTotal: {
        type: 'object',
        properties: { categoryId: OBJECT_ID, ars: CENTS, usd: CENTS },
      },
      CardTotal: {
        type: 'object',
        properties: { cardId: OBJECT_ID, ars: CENTS, usd: CENTS },
      },
      TagTotal: {
        type: 'object',
        properties: { tag: { type: 'string' }, ars: CENTS, usd: CENTS },
      },
      TrendPoint: {
        type: 'object',
        properties: {
          yearMonth: YEAR_MONTH,
          ingresosArs: CENTS,
          ingresosUsd: CENTS,
          gastosArs: CENTS,
          gastosUsd: CENTS,
          restoArs: CENTS,
          restoUsd: CENTS,
        },
      },
      RecurringExpense: {
        type: 'object',
        properties: {
          id: OBJECT_ID,
          categoryId: OBJECT_ID,
          subcategoryId: { ...OBJECT_ID, nullable: true },
          amount: CENTS,
          currency: CURRENCY,
          description: { type: 'string', nullable: true },
          paidBy: { type: 'string' },
          paymentMethod: { type: 'string' },
          cardId: { ...OBJECT_ID, nullable: true },
          tag: { type: 'string', nullable: true },
          active: { type: 'boolean' },
        },
      },
      RecurringCreateInput: {
        type: 'object',
        required: ['categoryId', 'amount', 'currency', 'paidBy', 'paymentMethod'],
        properties: {
          categoryId: OBJECT_ID,
          subcategoryId: OBJECT_ID,
          amount: { ...CENTS, minimum: 1 },
          currency: CURRENCY,
          description: { type: 'string', maxLength: 200 },
          paidBy: { type: 'string' },
          paymentMethod: { type: 'string' },
          cardId: OBJECT_ID,
          tag: { type: 'string', maxLength: 40 },
          active: { type: 'boolean', default: true },
        },
      },
      RecurringUpdateInput: {
        type: 'object',
        properties: {
          categoryId: OBJECT_ID,
          subcategoryId: { ...OBJECT_ID, nullable: true },
          amount: { ...CENTS, minimum: 1 },
          currency: CURRENCY,
          description: { type: 'string', maxLength: 200, nullable: true },
          paidBy: { type: 'string' },
          paymentMethod: { type: 'string' },
          cardId: { ...OBJECT_ID, nullable: true },
          tag: { type: 'string', maxLength: 40, nullable: true },
          active: { type: 'boolean' },
        },
      },
      Todo: {
        type: 'object',
        properties: {
          id: OBJECT_ID,
          title: { type: 'string' },
          notes: { type: 'string', nullable: true },
          done: { type: 'boolean' },
          doneAt: { ...EPOCH_MS, nullable: true },
          sort: { type: 'integer', description: 'Posición manual en el checklist (0-based).' },
          createdAt: EPOCH_MS,
        },
      },
      TodoCreateInput: {
        type: 'object',
        required: ['title'],
        properties: {
          title: { type: 'string', maxLength: 120 },
          notes: { type: 'string', maxLength: 500 },
        },
      },
      TodoUpdateInput: {
        type: 'object',
        properties: {
          title: { type: 'string', maxLength: 120 },
          notes: { type: 'string', maxLength: 500, nullable: true },
          done: { type: 'boolean', description: '`doneAt` lo sella el servidor.' },
        },
      },
      TodoReorderInput: {
        type: 'object',
        required: ['ids'],
        properties: {
          ids: {
            type: 'array',
            items: OBJECT_ID,
            description: 'Todos los ids del checklist, en el orden deseado.',
          },
        },
      },
    },
  },
} as const;
