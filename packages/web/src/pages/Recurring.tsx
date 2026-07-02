import type { RecurringExpense } from '@bv/shared';
import { ArrowLeft, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MoneyText } from '../components/MoneyText';
import { RecurringForm } from '../components/RecurringForm';
import { Card, EmptyState, SkeletonList } from '../components/ui';
import { useCatalog } from '../hooks/useCatalog';
import { useRecurring } from '../hooks/useRecurring';

export function Recurring() {
  const { data: catalog } = useCatalog();
  const { data: items, isLoading } = useRecurring();
  const [form, setForm] = useState<{ open: boolean; item: RecurringExpense | null }>({
    open: false,
    item: null,
  });

  const catById = useMemo(
    () => new Map((catalog?.categories ?? []).map((c) => [c.id, c])),
    [catalog],
  );

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col gap-4 px-5 py-8">
      <header className="flex items-center gap-3">
        <Link to="/" aria-label="Volver" className="text-muted hover:text-fg">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="font-semibold text-fg text-lg">Gastos recurrentes</h1>
      </header>

      <p className="text-muted text-sm">
        Plantillas (alquiler, servicios, suscripciones…) que se cargan automáticamente al crear un
        mes nuevo.
      </p>

      {isLoading || !catalog ? (
        <SkeletonList rows={4} />
      ) : (
        <>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setForm({ open: true, item: null })}
              className="inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-2 font-medium text-on-primary text-sm hover:bg-primary-strong"
            >
              <Plus size={16} /> Nuevo
            </button>
          </div>
          {items && items.length > 0 ? (
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
              {items.map((r) => {
                const cat = catById.get(r.categoryId);
                return (
                  <li key={r.id}>
                    <button
                      type="button"
                      onClick={() => setForm({ open: true, item: r })}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-surface-2"
                    >
                      <span className="text-lg">{cat?.emoji ?? '🔁'}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-fg">{cat?.label ?? 'Categoría'}</p>
                        <p className="truncate text-dim text-xs">
                          {r.description ?? ''}
                          {!r.active && ' · inactivo'}
                        </p>
                      </div>
                      <MoneyText
                        amount={r.amount}
                        currency={r.currency}
                        className="font-medium text-fg"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <EmptyState
              title="Sin recurrentes"
              description="Creá plantillas para no recargarlas cada mes."
            />
          )}

          <RecurringForm
            open={form.open}
            catalog={catalog}
            item={form.item}
            onClose={() => setForm({ open: false, item: null })}
          />
        </>
      )}
    </main>
  );
}
