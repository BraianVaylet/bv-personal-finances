import { fromMinor } from '@bv/shared';
import { Input } from './ui';

/** Formatea lo que se escribe a formato AR (1.234,56) en vivo. */
export function formatAmountTyping(raw: string): string {
  let s = raw.replace(/[^\d,]/g, '');
  const firstComma = s.indexOf(',');
  if (firstComma !== -1) {
    s = s.slice(0, firstComma + 1) + s.slice(firstComma + 1).replace(/,/g, '');
  }
  const [intPart, decPart] = s.split(',');
  const intFmt = (intPart ?? '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return decPart !== undefined ? `${intFmt},${decPart.slice(0, 2)}` : intFmt;
}

/** Convierte centavos a string de display AR para precargar el input. */
export function minorToInput(minor: number): string {
  if (!minor) return '';
  return new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(fromMinor(minor));
}

interface AmountInputProps {
  id?: string;
  value: string;
  onChange: (formatted: string) => void;
  placeholder?: string;
  required?: boolean;
}

/** Input de monto: teclado numérico + formateo automático mientras se escribe. */
export function AmountInput({
  id,
  value,
  onChange,
  placeholder = '0,00',
  required,
}: AmountInputProps) {
  return (
    <Input
      id={id}
      inputMode="decimal"
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(formatAmountTyping(e.target.value))}
      required={required}
    />
  );
}
