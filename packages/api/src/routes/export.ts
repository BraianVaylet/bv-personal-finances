import { fromMinor } from '@bv/shared';
import { Hono } from 'hono';
import { requireAuth } from '../middleware/auth';
import { parseYearMonth } from '../middleware/validate';
import type { Services } from '../services';
import type { AppEnv } from '../types';

const esc = (v: string | number): string => {
  const s = String(v);
  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const isoDate = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function exportRoutes(services: Services) {
  const r = new Hono<AppEnv>();
  r.use('*', requireAuth(services.sessions));

  // CSV de los gastos del mes (backup / puente con la planilla).
  r.get('/months/:ym/export.csv', async (c) => {
    const ym = parseYearMonth(c.req.param('ym'));
    const [expenses, catalog] = await Promise.all([
      services.expenses.list(ym, {}),
      services.catalog.getCatalog(),
    ]);
    const cat = new Map(catalog.categories.map((x) => [x.id, x.label]));
    const sub = new Map(catalog.subcategories.map((x) => [x.id, x.label]));
    const card = new Map(catalog.cards.map((x) => [x.id, x.label]));
    const member = new Map(catalog.members.map((x) => [x.key, x.label]));
    const method = new Map(catalog.paymentMethods.map((x) => [x.key, x.label]));

    const header = [
      'fecha',
      'categoria',
      'subcategoria',
      'monto',
      'moneda',
      'medio_pago',
      'tarjeta',
      'persona',
      'tag',
      'detalle',
    ];
    const lines = [header.join(',')];
    for (const e of expenses) {
      lines.push(
        [
          isoDate(e.date),
          esc(cat.get(e.categoryId) ?? ''),
          esc(e.subcategoryId ? (sub.get(e.subcategoryId) ?? '') : ''),
          fromMinor(e.amount),
          e.currency,
          esc(method.get(e.paymentMethod) ?? e.paymentMethod),
          esc(e.cardId ? (card.get(e.cardId) ?? '') : ''),
          esc(member.get(e.paidBy) ?? e.paidBy),
          esc(e.tag ?? ''),
          esc(e.description ?? ''),
        ].join(','),
      );
    }

    c.header('Content-Type', 'text/csv; charset=utf-8');
    c.header('Content-Disposition', `attachment; filename="gastos-${ym}.csv"`);
    return c.body(`﻿${lines.join('\n')}`); // BOM para que Excel detecte UTF-8
  });

  return r;
}
