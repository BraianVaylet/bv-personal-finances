import { type Expense, formatYearMonth } from '@bv/shared';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Download, Plus, RefreshCw, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExpenseForm } from '../components/ExpenseForm';
import { MoneyText } from '../components/MoneyText';
import { Alert, EmptyState, Label, Skeleton, SkeletonList } from '../components/ui';
import { useCatalog } from '../hooks/useCatalog';
import { useExpenses } from '../hooks/useExpenses';
import { useMonths, useSelectedMonth } from '../hooks/useMonths';
import { cn } from '../lib/cn';

const pad = (n: number) => String(n).padStart(2, '0');
/** "24/07": día y mes; el año ya lo da el encabezado del mes. */
const formatDay = (ms: number) => {
  const d = new Date(ms);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
};

export function Expenses() {
  const [month] = useSelectedMonth();
  const { data: months, isPending: monthsPending } = useMonths();
  const currentMonth = months?.find((m) => m.yearMonth === month);
  const monthExists = !!currentMonth;
  const monthClosed = currentMonth?.status === 'closed';
  const { data: catalog } = useCatalog();
  const { data: expenses, isLoading, isFetching } = useExpenses(month, monthExists);
  const qc = useQueryClient();

  function refresh() {
    qc.invalidateQueries({ queryKey: ['expenses', month] });
    qc.invalidateQueries({ queryKey: ['summary', month] });
    qc.invalidateQueries({ queryKey: ['reports', month] });
    qc.invalidateQueries({ queryKey: ['months'] });
  }

  const [catFilter, setCatFilter] = useState('');
  const [memberFilter, setMemberFilter] = useState('');
  const [q, setQ] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);

  const catById = useMemo(
    () => new Map((catalog?.categories ?? []).map((c) => [c.id, c])),
    [catalog],
  );
  const subById = useMemo(
    () => new Map((catalog?.subcategories ?? []).map((s) => [s.id, s])),
    [catalog],
  );
  const cardById = useMemo(() => new Map((catalog?.cards ?? []).map((c) => [c.id, c])), [catalog]);
  const memberByKey = useMemo(
    () => new Map((catalog?.members ?? []).map((m) => [m.key, m])),
    [catalog],
  );
  const methodByKey = useMemo(
    () => new Map((catalog?.paymentMethods ?? []).map((m) => [m.key, m])),
    [catalog],
  );

  const filtered = (expenses ?? []).filter((e) => {
    if (catFilter && e.categoryId !== catFilter) return false;
    if (memberFilter && e.paidBy !== memberFilter) return false;
    if (q && !(e.description ?? '').toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  });

  function openNew() {
    setEditing(null);
    setFormOpen(true);
  }
  function openEdit(e: Expense) {
    setEditing(e);
    setFormOpen(true);
  }

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col gap-4 px-5 py-8 pb-24">
      <header className="flex items-center gap-3">
        <Link to="/" aria-label="Volver" className="text-muted hover:text-fg">
          <ArrowLeft size={20} />
        </Link>
        <div className="flex-1">
          <h1 className="font-semibold text-fg text-lg leading-tight">Gastos</h1>
          <p className="text-dim text-xs capitalize">{formatYearMonth(month)}</p>
        </div>
        {monthExists && (
          <>
            <button
              type="button"
              onClick={refresh}
              disabled={isFetching}
              aria-label="Refrescar"
              className="text-muted hover:text-fg disabled:opacity-50"
            >
              <RefreshCw size={20} className={isFetching ? 'animate-spin' : ''} />
            </button>
            <a
              href={`/api/months/${month}/export.csv`}
              aria-label="Exportar CSV"
              className="text-muted hover:text-fg"
            >
              <Download size={20} />
            </a>
          </>
        )}
      </header>

      {monthsPending ? (
        <>
          <div className="flex gap-2">
            <Skeleton className="h-11 w-24 rounded-lg" />
            <Skeleton className="h-11 flex-1 rounded-lg" />
          </div>
          <SkeletonList rows={6} />
        </>
      ) : !monthExists ? (
        <EmptyState
          title="Mes sin crear"
          description="Creá este mes desde el inicio para cargar gastos."
          action={
            <Link to="/" className="text-primary text-sm hover:underline">
              Ir al inicio
            </Link>
          }
        />
      ) : (
        <>
          {monthClosed && (
            <Alert tone="warning">
              Mes cerrado. Reabrilo desde el Resumen para agregar o editar gastos.
            </Alert>
          )}
          <div className="flex flex-col gap-2">
            <div className="flex gap-2">
              <div className="min-w-0 flex-1">
                <Label htmlFor="f-cat">Categoría</Label>
                <select
                  id="f-cat"
                  value={catFilter}
                  onChange={(e) => setCatFilter(e.target.value)}
                  className="medano-field__input w-full text-sm"
                >
                  <option value="">Todas</option>
                  {(catalog?.categories ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.emoji ? `${c.emoji} ` : ''}
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="min-w-0 flex-1">
                <Label htmlFor="f-paidby">Usuario</Label>
                <select
                  id="f-paidby"
                  value={memberFilter}
                  onChange={(e) => setMemberFilter(e.target.value)}
                  className="medano-field__input w-full text-sm"
                >
                  <option value="">Todos</option>
                  {(catalog?.members ?? []).map((m) => (
                    <option key={m.key} value={m.key}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {/* Patrón nativo de medano: el ícono es un affix dentro del control,
                no un absolute encima del input (que se solapaba con el texto). */}
            <div className="medano-field__control w-full">
              <Search size={16} className="medano-field__affix" aria-hidden />
              <input
                className="medano-field__input medano-field__input--bare"
                aria-label="Buscar por detalle"
                placeholder="Buscar detalle…"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
            </div>
          </div>

          {isLoading ? (
            <SkeletonList rows={6} />
          ) : filtered.length === 0 ? (
            <EmptyState title="Sin gastos" description="Tocá ＋ para agregar el primero." />
          ) : (
            <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
              {filtered.map((e) => {
                const cat = catById.get(e.categoryId);
                const sub = e.subcategoryId ? subById.get(e.subcategoryId) : null;
                const card = e.cardId ? cardById.get(e.cardId) : null;
                const member = memberByKey.get(e.paidBy);
                // Crédito: se paga el mes siguiente, se atenúa para distinguirlo.
                const isCredit = methodByKey.get(e.paymentMethod)?.requiresCard ?? false;
                return (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => !monthClosed && openEdit(e)}
                      className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-surface-2"
                    >
                      <span className={cn('text-lg', isCredit && 'opacity-60')}>
                        {cat?.emoji ?? '💸'}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className={cn('truncate', isCredit ? 'text-muted' : 'text-fg')}>
                            {cat?.label ?? 'Categoría'}
                          </p>
                          <span className="shrink-0 text-dim text-xs tabular-nums">
                            {formatDay(e.date)}
                          </span>
                          {isCredit && (
                            <span className="shrink-0 rounded bg-surface-2 px-1.5 py-0.5 font-medium text-[10px] text-muted uppercase tracking-wide">
                              crédito
                            </span>
                          )}
                        </div>
                        {sub && (
                          <p
                            className={cn('truncate text-xs', isCredit ? 'text-dim' : 'text-muted')}
                          >
                            {sub.emoji ? `${sub.emoji} ` : ''}
                            {sub.label}
                          </p>
                        )}
                        <p className="truncate text-dim text-xs">
                          {[
                            member?.label,
                            card
                              ? card.label
                              : (methodByKey.get(e.paymentMethod)?.label ?? e.paymentMethod),
                            e.tag ? `#${e.tag}` : null,
                            e.description,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                      <MoneyText
                        amount={e.amount}
                        currency={e.currency}
                        className={cn('font-medium', isCredit ? 'text-muted' : 'text-fg')}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {monthExists && catalog && !monthClosed && (
        <>
          <button
            type="button"
            onClick={openNew}
            aria-label="Agregar gasto"
            className="fixed right-5 bottom-6 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-on-primary shadow-lg transition-colors hover:bg-primary-strong"
          >
            <Plus size={24} />
          </button>
          <ExpenseForm
            open={formOpen}
            yearMonth={month}
            catalog={catalog}
            expense={editing}
            onClose={() => setFormOpen(false)}
          />
        </>
      )}
    </main>
  );
}
