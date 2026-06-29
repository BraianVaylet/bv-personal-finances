// Dinero en enteros (unidad mínima = centavos). Evita errores de float.
// Ver docs/DATA_MODEL.md "Convenciones" y docs/FUNCTIONAL.md §4.
import type { Currency } from './constants';

const DECIMALS = 2;
const FACTOR = 10 ** DECIMALS;

/**
 * Convierte un monto a centavos (entero).
 * Acepta number (12.34) o string en formato AR ("1.234,56") o simple ("1234.56").
 */
export function toMinor(input: string | number): number {
  if (typeof input === 'number') {
    if (!Number.isFinite(input)) throw new Error(`Monto inválido: ${input}`);
    return Math.round(input * FACTOR);
  }
  const raw = input.trim().replace(/\s/g, '');
  // Quita el punto de miles (punto seguido de exactamente 3 dígitos y luego no-dígito o fin).
  const noThousands = raw.replace(/\.(?=\d{3}(\D|$))/g, '');
  // La coma decimal pasa a punto.
  const normalized = noThousands.replace(',', '.');
  const n = Number(normalized);
  if (Number.isNaN(n)) throw new Error(`Monto inválido: ${input}`);
  return Math.round(n * FACTOR);
}

/** Convierte centavos a unidad mayor (123456 -> 1234.56). */
export function fromMinor(minor: number): number {
  return minor / FACTOR;
}

/** Formatea centavos como moneda local (es-AR por defecto). */
export function formatMoney(minor: number, currency: Currency, locale = 'es-AR'): string {
  return new Intl.NumberFormat(locale, { style: 'currency', currency }).format(fromMinor(minor));
}
