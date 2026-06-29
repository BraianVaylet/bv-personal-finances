import { CURRENCIES, type Currency } from '@bv/shared';
import { cn } from '../lib/cn';

interface CurrencyToggleProps {
  value: Currency;
  onChange: (c: Currency) => void;
}

export function CurrencyToggle({ value, onChange }: CurrencyToggleProps) {
  return (
    <div className="inline-flex rounded-lg border border-border bg-surface p-0.5">
      {CURRENCIES.map((c) => (
        <button
          key={c}
          type="button"
          onClick={() => onChange(c)}
          className={cn(
            'rounded-md px-3 py-1 font-medium text-sm transition-colors',
            value === c ? 'bg-primary text-on-primary' : 'text-muted hover:text-fg',
          )}
        >
          {c}
        </button>
      ))}
    </div>
  );
}
