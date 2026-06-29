import { describe, expect, it } from 'vitest';
import { formatMoney, fromMinor, toMinor } from './money';

describe('toMinor', () => {
  it('convierte números a centavos', () => {
    expect(toMinor(1234.56)).toBe(123456);
    expect(toMinor(1.1)).toBe(110);
    expect(toMinor(0)).toBe(0);
  });

  it('parsea formato AR con miles y coma decimal', () => {
    expect(toMinor('1.234,56')).toBe(123456);
    expect(toMinor('1.234.567,89')).toBe(123456789);
    expect(toMinor('1.10')).toBe(110);
    expect(toMinor('1234.56')).toBe(123456);
  });

  it('lanza con entradas inválidas', () => {
    expect(() => toMinor('abc')).toThrow();
    expect(() => toMinor(Number.NaN)).toThrow();
  });
});

describe('fromMinor', () => {
  it('invierte toMinor', () => {
    expect(fromMinor(123456)).toBe(1234.56);
    expect(fromMinor(toMinor(99.99))).toBe(99.99);
  });
});

describe('formatMoney', () => {
  it('incluye el monto formateado', () => {
    // Normaliza espacios (Intl usa NBSP) para una aserción estable.
    const out = formatMoney(123456, 'ARS').replace(/ /g, ' ');
    expect(out).toContain('1.234,56');
  });
});
