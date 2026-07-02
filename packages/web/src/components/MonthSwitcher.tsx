import { formatYearMonth, shiftYearMonth } from '@bv/shared';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useCreateMonth, useMonths } from '../hooks/useMonths';
import { Button } from './ui';

interface MonthSwitcherProps {
  value: string;
  onChange: (ym: string) => void;
}

/** Navega entre meses y permite crear el seleccionado si no existe. */
export function MonthSwitcher({ value, onChange }: MonthSwitcherProps) {
  const { data: months, isPending } = useMonths();
  const create = useCreateMonth();
  const exists = months?.some((m) => m.yearMonth === value) ?? false;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between rounded-lg border border-border bg-surface px-2 py-1.5">
        <button
          type="button"
          aria-label="Mes anterior"
          onClick={() => onChange(shiftYearMonth(value, -1))}
          className="rounded-md p-2 text-muted hover:bg-surface-2 hover:text-fg"
        >
          <ChevronLeft size={18} />
        </button>
        <span className="font-medium text-fg capitalize">{formatYearMonth(value)}</span>
        <button
          type="button"
          aria-label="Mes siguiente"
          onClick={() => onChange(shiftYearMonth(value, 1))}
          className="rounded-md p-2 text-muted hover:bg-surface-2 hover:text-fg"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      {!isPending && !exists && (
        <Button
          variant="secondary"
          size="sm"
          className="w-full"
          loading={create.isPending}
          onClick={() => create.mutate({ yearMonth: value })}
        >
          <Plus size={16} /> Crear {formatYearMonth(value)}
        </Button>
      )}
    </div>
  );
}
