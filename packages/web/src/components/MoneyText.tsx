import { type Currency, formatMoney } from '@bv/shared';
import { cn } from '../lib/cn';

interface MoneyTextProps {
  amount: number; // centavos
  currency: Currency;
  className?: string;
}

export function MoneyText({ amount, currency, className }: MoneyTextProps) {
  return <span className={cn('tabular-nums', className)}>{formatMoney(amount, currency)}</span>;
}
