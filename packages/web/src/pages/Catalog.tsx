import type { Category, CreditCard, Group, PaymentMethodDef, Subcategory } from '@bv/shared';
import { Archive, ArchiveRestore, ArrowLeft, Pencil, Plus, Trash2 } from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { GroupForm } from '../components/GroupForm';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Label,
  Modal,
  Skeleton,
} from '../components/ui';
import {
  useCardsAdmin,
  useCatalog,
  useCategoriesAdmin,
  usePaymentMethodsAdmin,
  useSubcategoriesAdmin,
} from '../hooks/useCatalog';
import { useGroupMutations, useGroups } from '../hooks/useGroups';
import { ApiError } from '../lib/apiClient';
import { cn } from '../lib/cn';

type Tab = 'categories' | 'subcategories' | 'cards' | 'payments' | 'groups';

const TABS: { key: Tab; label: string }[] = [
  { key: 'categories', label: 'Categorías' },
  { key: 'subcategories', label: 'Subcat.' },
  { key: 'cards', label: 'Tarjetas' },
  { key: 'payments', label: 'Pagos' },
  { key: 'groups', label: 'Grupos' },
];

export function Catalog() {
  const [tab, setTab] = useState<Tab>('categories');

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col gap-5 px-5 py-8">
      <header className="flex items-center gap-3">
        <Link to="/" aria-label="Volver" className="text-muted hover:text-fg">
          <ArrowLeft size={20} />
        </Link>
        <h1 className="font-semibold text-fg text-lg">Catálogos</h1>
      </header>

      <div className="flex gap-1 rounded-lg border border-border bg-surface p-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={cn(
              'flex-1 rounded-md py-2 font-medium text-sm transition-colors',
              tab === t.key ? 'bg-primary text-on-primary' : 'text-muted hover:bg-surface-2',
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'categories' && <CategoriesSection />}
      {tab === 'subcategories' && <SubcategoriesSection />}
      {tab === 'cards' && <CardsSection />}
      {tab === 'payments' && <PaymentMethodsSection />}
      {tab === 'groups' && <GroupsSection />}
    </main>
  );
}

/** Orden alfabético (locale es, insensible a mayúsculas/acentos) por un campo texto. */
function sortByText<T>(arr: T[], key: (t: T) => string): T[] {
  return [...arr].sort((a, b) => key(a).localeCompare(key(b), 'es', { sensitivity: 'base' }));
}

/** Placeholder de una sección de catálogo: botón "Nuevo" + filas fantasma. */
function SectionSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <section>
      <div className="mb-2 flex justify-end">
        <Skeleton className="h-9 w-24 rounded-lg" />
      </div>
      <Card>
        <ListRowsSkeleton rows={rows} />
      </Card>
    </section>
  );
}

/** Filas fantasma con la forma de Row (emoji + label + acciones). */
function ListRowsSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }, (_, i) => `cat-row-${i}`).map((k) => (
        <div
          key={k}
          className="flex items-center gap-3 border-border border-b py-2.5 last:border-0"
        >
          <Skeleton className="h-6 w-6 rounded-full" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-4 w-14" />
        </div>
      ))}
    </>
  );
}

// ── Medios de pago ──
function PaymentMethodsSection() {
  const { list, create, update, archive, remove } = usePaymentMethodsAdmin();
  const [editing, setEditing] = useState<PaymentMethodDef | null>(null);
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState<PaymentMethodDef | null>(null);
  const [label, setLabel] = useState('');
  const [emoji, setEmoji] = useState('');
  const [requiresCard, setRequiresCard] = useState(false);

  function close() {
    setCreating(false);
    setEditing(null);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    const body = { label, emoji: emoji || undefined, requiresCard };
    if (editing) update.mutate({ id: editing.id, ...body }, { onSuccess: close });
    else create.mutate(body, { onSuccess: close });
  }
  const deleteError = remove.error instanceof ApiError ? remove.error.message : undefined;

  if (list.isLoading) return <SectionSkeleton />;

  return (
    <section>
      <div className="mb-2 flex justify-end">
        <Button
          size="sm"
          onClick={() => {
            setLabel('');
            setEmoji('');
            setRequiresCard(false);
            setCreating(true);
          }}
        >
          <Plus size={16} /> Nuevo
        </Button>
      </div>
      <Card>
        {list.data && list.data.length > 0 ? (
          sortByText(list.data, (m) => m.label).map((pm) => (
            <Row
              key={pm.id}
              emoji={pm.emoji}
              label={pm.requiresCard ? `${pm.label} · tarjeta` : pm.label}
              archived={pm.archivedAt !== null}
              onEdit={() => {
                setLabel(pm.label);
                setEmoji(pm.emoji ?? '');
                setRequiresCard(pm.requiresCard);
                setEditing(pm);
              }}
              onArchive={() => archive.mutate({ id: pm.id, archived: pm.archivedAt === null })}
              onDelete={() => {
                remove.reset();
                setToDelete(pm);
              }}
            />
          ))
        ) : (
          <EmptyState title="Sin medios de pago" description="Agregá efectivo, débito, crédito…" />
        )}
      </Card>

      <Modal
        open={creating || editing !== null}
        onClose={close}
        title={editing ? 'Editar medio de pago' : 'Nuevo medio de pago'}
      >
        <form onSubmit={submit} className="space-y-3">
          <div>
            <Label htmlFor="pm-label">Nombre</Label>
            <Input
              id="pm-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              required
            />
          </div>
          <div className="w-24">
            <Label htmlFor="pm-emoji">Emoji</Label>
            <Input id="pm-emoji" value={emoji} onChange={(e) => setEmoji(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-fg text-sm">
            <input
              type="checkbox"
              checked={requiresCard}
              onChange={(e) => setRequiresCard(e.target.checked)}
            />
            Requiere elegir tarjeta
          </label>
          <Button type="submit" className="w-full" loading={create.isPending || update.isPending}>
            Guardar
          </Button>
        </form>
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Borrar medio de pago"
        message={`¿Borrar "${toDelete?.label}"? Si está en uso, archivalo en su lugar.`}
        loading={remove.isPending}
        error={deleteError}
        onClose={() => setToDelete(null)}
        onConfirm={() =>
          toDelete && remove.mutate(toDelete.id, { onSuccess: () => setToDelete(null) })
        }
      />
    </section>
  );
}

// ── Grupos (tablas 🟢 configurables) ──
function GroupsSection() {
  const { data: catalog } = useCatalog();
  const { data: groups, isLoading } = useGroups();
  const { remove } = useGroupMutations();
  const [form, setForm] = useState<{ open: boolean; item: Group | null }>({
    open: false,
    item: null,
  });
  const [toDelete, setToDelete] = useState<Group | null>(null);
  const deleteError = remove.error instanceof ApiError ? remove.error.message : undefined;

  if (isLoading || !catalog) return <SectionSkeleton />;

  return (
    <section>
      <div className="mb-2 flex justify-end">
        <Button size="sm" onClick={() => setForm({ open: true, item: null })}>
          <Plus size={16} /> Nuevo
        </Button>
      </div>
      <Card>
        {groups && groups.length > 0 ? (
          sortByText(groups, (g) => g.name).map((g) => (
            <div
              key={g.id}
              className="flex items-center gap-3 border-border border-b py-2 last:border-0"
            >
              <span className="text-lg">{g.emoji ?? '🟢'}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-fg">{g.name}</p>
                <p className="text-dim text-xs">{g.selectors.length} selector(es)</p>
              </div>
              <button
                type="button"
                onClick={() => setForm({ open: true, item: g })}
                aria-label="Editar"
                className="text-muted hover:text-fg"
              >
                <Pencil size={16} />
              </button>
              <button
                type="button"
                onClick={() => {
                  remove.reset();
                  setToDelete(g);
                }}
                aria-label="Borrar"
                className="text-muted hover:text-danger"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))
        ) : (
          <EmptyState title="Sin grupos" description="Creá grupos para las tablas de reportes." />
        )}
      </Card>

      <GroupForm
        open={form.open}
        catalog={catalog}
        group={form.item}
        onClose={() => setForm({ open: false, item: null })}
      />

      <ConfirmDialog
        open={toDelete !== null}
        title="Borrar grupo"
        message={`¿Borrar el grupo "${toDelete?.name}"? No afecta los gastos.`}
        loading={remove.isPending}
        error={deleteError}
        onClose={() => setToDelete(null)}
        onConfirm={() =>
          toDelete && remove.mutate(toDelete.id, { onSuccess: () => setToDelete(null) })
        }
      />
    </section>
  );
}

// ── Fila genérica ──
function Row({
  emoji,
  label,
  archived,
  meta,
  onEdit,
  onArchive,
  onDelete,
}: {
  emoji?: string | null;
  label: string;
  archived: boolean;
  meta?: string;
  onEdit: () => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="flex items-center gap-3 border-border border-b py-2 last:border-0">
      <span className="text-lg">{emoji ?? ''}</span>
      <span className={cn('flex-1 truncate text-fg', archived && 'text-dim line-through')}>
        {label}
      </span>
      {meta && <span className="shrink-0 text-dim text-xs">{meta}</span>}
      {archived && <span className="text-dim text-xs">archivada</span>}
      <button
        type="button"
        onClick={onEdit}
        aria-label="Editar"
        className="text-muted hover:text-fg"
      >
        <Pencil size={16} />
      </button>
      <button
        type="button"
        onClick={onArchive}
        aria-label={archived ? 'Desarchivar' : 'Archivar'}
        className="text-muted hover:text-fg"
      >
        {archived ? <ArchiveRestore size={16} /> : <Archive size={16} />}
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label="Borrar"
        className="text-muted hover:text-danger"
      >
        <Trash2 size={16} />
      </button>
    </div>
  );
}

// ── Categorías ──
function CategoriesSection() {
  const { list, create, update, archive, remove } = useCategoriesAdmin();
  const { data: catalog } = useCatalog();
  const [editing, setEditing] = useState<Category | null>(null);
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState<Category | null>(null);

  // Subcategorías (no archivadas) por categoría, para el conteo de cada fila.
  const subCountByCat = useMemo(() => {
    const m = new Map<string, number>();
    for (const s of catalog?.subcategories ?? []) {
      m.set(s.categoryId, (m.get(s.categoryId) ?? 0) + 1);
    }
    return m;
  }, [catalog]);

  const [label, setLabel] = useState('');
  const [emoji, setEmoji] = useState('');
  const [color, setColor] = useState('');

  function openCreate() {
    setLabel('');
    setEmoji('');
    setColor('');
    setCreating(true);
  }
  function openEdit(cat: Category) {
    setLabel(cat.label);
    setEmoji(cat.emoji ?? '');
    setColor(cat.color ?? '');
    setEditing(cat);
  }
  function close() {
    setCreating(false);
    setEditing(null);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    const body = { label, emoji: emoji || undefined, color: color || undefined };
    if (editing) update.mutate({ id: editing.id, ...body }, { onSuccess: close });
    else create.mutate(body, { onSuccess: close });
  }

  const deleteError = remove.error instanceof ApiError ? remove.error.message : undefined;

  if (list.isLoading) return <SectionSkeleton />;

  return (
    <section>
      <div className="mb-2 flex justify-end">
        <Button size="sm" onClick={openCreate}>
          <Plus size={16} /> Nueva
        </Button>
      </div>
      <Card>
        {list.data && list.data.length > 0 ? (
          sortByText(list.data, (c) => c.label).map((cat) => {
            const n = subCountByCat.get(cat.id) ?? 0;
            return (
              <Row
                key={cat.id}
                emoji={cat.emoji}
                label={cat.label}
                archived={cat.archivedAt !== null}
                meta={n > 0 ? `${n} subcat.` : undefined}
                onEdit={() => openEdit(cat)}
                onArchive={() => archive.mutate({ id: cat.id, archived: cat.archivedAt === null })}
                onDelete={() => {
                  remove.reset();
                  setToDelete(cat);
                }}
              />
            );
          })
        ) : (
          <EmptyState title="Sin categorías" description="Creá la primera." />
        )}
      </Card>

      <Modal
        open={creating || editing !== null}
        onClose={close}
        title={editing ? 'Editar categoría' : 'Nueva categoría'}
      >
        <form onSubmit={submit} className="space-y-3">
          <div>
            <Label htmlFor="c-label">Nombre</Label>
            <Input id="c-label" value={label} onChange={(e) => setLabel(e.target.value)} required />
          </div>
          <div className="flex gap-3">
            <div className="w-20">
              <Label htmlFor="c-emoji">Emoji</Label>
              <Input id="c-emoji" value={emoji} onChange={(e) => setEmoji(e.target.value)} />
            </div>
            <div className="flex-1">
              <Label htmlFor="c-color">Color</Label>
              <Input
                id="c-color"
                placeholder="#C96442"
                value={color}
                onChange={(e) => setColor(e.target.value)}
              />
            </div>
          </div>
          <Button type="submit" className="w-full" loading={create.isPending || update.isPending}>
            Guardar
          </Button>
        </form>
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Borrar categoría"
        message={`¿Borrar "${toDelete?.label}"? Si está en uso, archivala en su lugar.`}
        loading={remove.isPending}
        error={deleteError}
        onClose={() => setToDelete(null)}
        onConfirm={() =>
          toDelete && remove.mutate(toDelete.id, { onSuccess: () => setToDelete(null) })
        }
      />
    </section>
  );
}

// ── Subcategorías ──
function SubcategoriesSection() {
  const cats = useCategoriesAdmin();
  const active = cats.list.data?.filter((c) => c.archivedAt === null) ?? [];
  const [categoryId, setCategoryId] = useState<string>('');
  const selected = categoryId || active[0]?.id || '';
  const { list, create, update, archive, remove } = useSubcategoriesAdmin(selected || undefined);

  const [editing, setEditing] = useState<Subcategory | null>(null);
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState<Subcategory | null>(null);
  const [label, setLabel] = useState('');
  const [emoji, setEmoji] = useState('');

  function close() {
    setCreating(false);
    setEditing(null);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (editing)
      update.mutate({ id: editing.id, label, emoji: emoji || undefined }, { onSuccess: close });
    else
      create.mutate(
        { categoryId: selected, label, emoji: emoji || undefined },
        { onSuccess: close },
      );
  }
  const deleteError = remove.error instanceof ApiError ? remove.error.message : undefined;

  return (
    <section className="space-y-3">
      <div>
        <Label htmlFor="parent">Categoría</Label>
        <select
          id="parent"
          value={selected}
          onChange={(e) => setCategoryId(e.target.value)}
          className="h-11 w-full rounded-lg border border-border bg-surface px-3 text-fg"
        >
          {active.map((c) => (
            <option key={c.id} value={c.id}>
              {c.emoji ? `${c.emoji} ` : ''}
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <div className="flex justify-end">
        <Button
          size="sm"
          disabled={!selected}
          onClick={() => {
            setLabel('');
            setEmoji('');
            setCreating(true);
          }}
        >
          <Plus size={16} /> Nueva
        </Button>
      </div>

      <Card>
        {list.isLoading ? (
          <ListRowsSkeleton />
        ) : list.data && list.data.length > 0 ? (
          sortByText(list.data, (s) => s.label).map((sub) => (
            <Row
              key={sub.id}
              emoji={sub.emoji}
              label={sub.label}
              archived={sub.archivedAt !== null}
              onEdit={() => {
                setLabel(sub.label);
                setEmoji(sub.emoji ?? '');
                setEditing(sub);
              }}
              onArchive={() => archive.mutate({ id: sub.id, archived: sub.archivedAt === null })}
              onDelete={() => {
                remove.reset();
                setToDelete(sub);
              }}
            />
          ))
        ) : (
          <EmptyState
            title="Sin subcategorías"
            description="Creá la primera para esta categoría."
          />
        )}
      </Card>

      <Modal
        open={creating || editing !== null}
        onClose={close}
        title={editing ? 'Editar subcategoría' : 'Nueva subcategoría'}
      >
        <form onSubmit={submit} className="space-y-3">
          <div>
            <Label htmlFor="s-label">Nombre</Label>
            <Input id="s-label" value={label} onChange={(e) => setLabel(e.target.value)} required />
          </div>
          <div className="w-24">
            <Label htmlFor="s-emoji">Emoji</Label>
            <Input id="s-emoji" value={emoji} onChange={(e) => setEmoji(e.target.value)} />
          </div>
          <Button type="submit" className="w-full" loading={create.isPending || update.isPending}>
            Guardar
          </Button>
        </form>
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Borrar subcategoría"
        message={`¿Borrar "${toDelete?.label}"? Si está en uso, archivala en su lugar.`}
        loading={remove.isPending}
        error={deleteError}
        onClose={() => setToDelete(null)}
        onConfirm={() =>
          toDelete && remove.mutate(toDelete.id, { onSuccess: () => setToDelete(null) })
        }
      />
    </section>
  );
}

// ── Tarjetas ──
function CardsSection() {
  const { list, create, update, archive, remove } = useCardsAdmin();
  const [editing, setEditing] = useState<CreditCard | null>(null);
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState<CreditCard | null>(null);
  const [label, setLabel] = useState('');
  const [brand, setBrand] = useState('');

  function close() {
    setCreating(false);
    setEditing(null);
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    const body = { label, brand: brand || undefined };
    if (editing) update.mutate({ id: editing.id, ...body }, { onSuccess: close });
    else create.mutate(body, { onSuccess: close });
  }
  const deleteError = remove.error instanceof ApiError ? remove.error.message : undefined;

  if (list.isLoading) return <SectionSkeleton />;

  return (
    <section>
      <div className="mb-2 flex justify-end">
        <Button
          size="sm"
          onClick={() => {
            setLabel('');
            setBrand('');
            setCreating(true);
          }}
        >
          <Plus size={16} /> Nueva
        </Button>
      </div>
      <Card>
        {list.data && list.data.length > 0 ? (
          sortByText(list.data, (c) => c.label).map((card) => (
            <Row
              key={card.id}
              emoji="💳"
              label={card.label}
              archived={card.archivedAt !== null}
              onEdit={() => {
                setLabel(card.label);
                setBrand(card.brand ?? '');
                setEditing(card);
              }}
              onArchive={() => archive.mutate({ id: card.id, archived: card.archivedAt === null })}
              onDelete={() => {
                remove.reset();
                setToDelete(card);
              }}
            />
          ))
        ) : (
          <EmptyState title="Sin tarjetas" description="Agregá Visa, Mastercard, etc." />
        )}
      </Card>

      <Modal
        open={creating || editing !== null}
        onClose={close}
        title={editing ? 'Editar tarjeta' : 'Nueva tarjeta'}
      >
        <form onSubmit={submit} className="space-y-3">
          <div>
            <Label htmlFor="card-label">Nombre</Label>
            <Input
              id="card-label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="card-brand">Marca (opcional)</Label>
            <Input
              id="card-brand"
              placeholder="visa / master"
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
            />
          </div>
          <Button type="submit" className="w-full" loading={create.isPending || update.isPending}>
            Guardar
          </Button>
        </form>
      </Modal>

      <ConfirmDialog
        open={toDelete !== null}
        title="Borrar tarjeta"
        message={`¿Borrar "${toDelete?.label}"? Si está en uso, archivala en su lugar.`}
        loading={remove.isPending}
        error={deleteError}
        onClose={() => setToDelete(null)}
        onConfirm={() =>
          toDelete && remove.mutate(toDelete.id, { onSuccess: () => setToDelete(null) })
        }
      />
    </section>
  );
}
