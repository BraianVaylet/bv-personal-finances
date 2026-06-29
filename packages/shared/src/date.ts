// Helpers de "yearMonth" (AAAA-MM). Puros, sin zona horaria (se usa la fecha local).

export const YEAR_MONTH_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

export function isValidYearMonth(ym: string): boolean {
  return YEAR_MONTH_RE.test(ym);
}

/** yearMonth del mes actual (fecha local). */
export function currentYearMonth(d: Date = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** Desplaza un yearMonth en `delta` meses (puede ser negativo). */
export function shiftYearMonth(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number);
  const base = (y ?? 0) * 12 + (m ?? 1) - 1 + delta;
  const year = Math.floor(base / 12);
  const month = (base % 12) + 1;
  return `${year}-${String(month).padStart(2, '0')}`;
}

const MONTHS_ES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

/** Etiqueta legible: "2026-06" → "junio 2026". */
export function formatYearMonth(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  const name = MONTHS_ES[(m ?? 1) - 1] ?? '';
  return `${name} ${y}`;
}
