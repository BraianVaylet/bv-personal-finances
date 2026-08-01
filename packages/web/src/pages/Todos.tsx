import type { Todo } from '@bv/shared';
import { ArrowLeft, ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TodoForm } from '../components/TodoForm';
import { EmptyState, SkeletonList } from '../components/ui';
import { useTodoMutations, useTodos } from '../hooks/useTodos';

const pad = (n: number) => String(n).padStart(2, '0');
/** "24/07/26": los pendientes no cuelgan de un mes, así que el año hace falta. */
const formatDate = (ms: number) => {
  const d = new Date(ms);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${String(d.getFullYear()).slice(-2)}`;
};

/** Devuelve los ids con el ítem de `index` movido un lugar en `dir`. */
function swapped(items: Todo[], index: number, dir: -1 | 1): string[] {
  const ids = items.map((t) => t.id);
  const target = index + dir;
  const a = ids[index];
  const b = ids[target];
  if (a === undefined || b === undefined) return ids;
  ids[index] = b;
  ids[target] = a;
  return ids;
}

export function Todos() {
  const { data: items, isLoading } = useTodos();
  const { update, reorder } = useTodoMutations();
  const [form, setForm] = useState<{ open: boolean; item: Todo | null }>({
    open: false,
    item: null,
  });

  const total = items?.length ?? 0;
  const doneCount = items?.filter((t) => t.done).length ?? 0;

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col gap-4 px-5 py-8">
      <header className="flex items-center gap-3">
        <Link to="/" aria-label="Volver" className="text-muted hover:text-fg">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="font-semibold text-fg text-lg">Pendientes</h1>
      </header>

      <p className="text-muted text-sm">
        Checklist de tareas del hogar. Ordenalas con las flechas y tocá una para editarla.
      </p>

      {isLoading ? (
        <SkeletonList rows={4} />
      ) : (
        <>
          <div className="flex items-center justify-between">
            <span className="text-dim text-sm">
              {total === 0 ? 'Sin tareas' : `${doneCount} de ${total} completadas`}
            </span>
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
              {items.map((t, i) => (
                <li key={t.id} className="flex items-center gap-3 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={t.done}
                    aria-label={`Completar ${t.title}`}
                    onChange={(e) => update.mutate({ id: t.id, done: e.target.checked })}
                    className="h-5 w-5 shrink-0 accent-primary"
                  />
                  <button
                    type="button"
                    aria-label={`Editar ${t.title}`}
                    onClick={() => setForm({ open: true, item: t })}
                    className="min-w-0 flex-1 text-left"
                  >
                    <p className={`truncate ${t.done ? 'text-dim line-through' : 'text-fg'}`}>
                      {t.title}
                    </p>
                    <p className="truncate text-dim text-xs">
                      {formatDate(t.createdAt)}
                      {t.notes ? ` · ${t.notes}` : ''}
                    </p>
                  </button>
                  {/* En fila y con área de toque de 40px: apilados verticalmente
                      quedaban a ~18px uno del otro y en mobile se erraba el tap. */}
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Subir ${t.title}`}
                      disabled={i === 0 || reorder.isPending}
                      onClick={() => reorder.mutate(swapped(items, i, -1))}
                      className="flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg disabled:pointer-events-none disabled:opacity-30"
                    >
                      <ChevronUp size={20} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Bajar ${t.title}`}
                      disabled={i === items.length - 1 || reorder.isPending}
                      onClick={() => reorder.mutate(swapped(items, i, 1))}
                      className="flex h-10 w-10 items-center justify-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg disabled:pointer-events-none disabled:opacity-30"
                    >
                      <ChevronDown size={20} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="Sin pendientes"
              description="Anotá lo que falta hacer este mes y tildalo cuando lo resuelvas."
            />
          )}

          <TodoForm
            open={form.open}
            item={form.item}
            onClose={() => setForm({ open: false, item: null })}
          />
        </>
      )}
    </main>
  );
}
