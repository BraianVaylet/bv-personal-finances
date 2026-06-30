import type { Catalog, Group, GroupSelectorInput } from '@bv/shared';
import { type FormEvent, useEffect, useState } from 'react';
import { useGroupMutations } from '../hooks/useGroups';
import { ApiError } from '../lib/apiClient';
import { Button, FieldError, Input, Label, Modal } from './ui';

interface GroupFormProps {
  open: boolean;
  catalog: Catalog;
  group?: Group | null;
  onClose: () => void;
}

export function GroupForm({ open, catalog, group, onClose }: GroupFormProps) {
  const { create, update } = useGroupMutations();
  const editing = !!group;

  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('');
  const [cats, setCats] = useState<Set<string>>(new Set());
  const [subs, setSubs] = useState<Set<string>>(new Set());
  const [tags, setTags] = useState('');
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!open) return;
    setError(undefined);
    setName(group?.name ?? '');
    setEmoji(group?.emoji ?? '');
    const c = new Set<string>();
    const s = new Set<string>();
    const t: string[] = [];
    for (const sel of group?.selectors ?? []) {
      if (sel.type === 'category' && sel.refId) c.add(sel.refId);
      else if (sel.type === 'subcategory' && sel.refId) s.add(sel.refId);
      else if (sel.type === 'tag' && sel.value) t.push(sel.value);
    }
    setCats(c);
    setSubs(s);
    setTags(t.join(', '));
  }, [open, group]);

  const apiError =
    (create.error instanceof ApiError && create.error.message) ||
    (update.error instanceof ApiError && update.error.message) ||
    undefined;

  function toggle(set: Set<string>, setter: (s: Set<string>) => void, id: string) {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setter(next);
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    const selectors: GroupSelectorInput[] = [
      ...[...cats].map((refId) => ({ type: 'category' as const, refId })),
      ...[...subs].map((refId) => ({ type: 'subcategory' as const, refId })),
      ...tags
        .split(',')
        .map((t) => t.replace(/\s/g, ''))
        .filter(Boolean)
        .map((value) => ({ type: 'tag' as const, value })),
    ];
    if (selectors.length === 0) {
      setError('Agregá al menos un selector (categoría, subcategoría o tag).');
      return;
    }
    const body = { name, emoji: emoji || undefined, selectors };
    if (editing && group) update.mutate({ id: group.id, ...body }, { onSuccess: onClose });
    else create.mutate(body, { onSuccess: onClose });
  }

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Editar grupo' : 'Nuevo grupo'}>
      <form onSubmit={submit} className="space-y-3">
        <div className="flex gap-3">
          <div className="flex-1">
            <Label htmlFor="g-name">Nombre</Label>
            <Input id="g-name" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div className="w-20">
            <Label htmlFor="g-emoji">Emoji</Label>
            <Input id="g-emoji" value={emoji} onChange={(e) => setEmoji(e.target.value)} />
          </div>
        </div>

        <div>
          <Label>Categorías</Label>
          <div className="max-h-32 overflow-y-auto rounded-lg border border-border p-2">
            {catalog.categories.map((c) => (
              <label key={c.id} className="flex items-center gap-2 py-0.5 text-fg text-sm">
                <input
                  type="checkbox"
                  checked={cats.has(c.id)}
                  onChange={() => toggle(cats, setCats, c.id)}
                />
                {c.emoji ? `${c.emoji} ` : ''}
                {c.label}
              </label>
            ))}
          </div>
        </div>

        {catalog.subcategories.length > 0 && (
          <div>
            <Label>Subcategorías</Label>
            <div className="max-h-32 overflow-y-auto rounded-lg border border-border p-2">
              {catalog.subcategories.map((s) => (
                <label key={s.id} className="flex items-center gap-2 py-0.5 text-fg text-sm">
                  <input
                    type="checkbox"
                    checked={subs.has(s.id)}
                    onChange={() => toggle(subs, setSubs, s.id)}
                  />
                  {s.label}
                </label>
              ))}
            </div>
          </div>
        )}

        <div>
          <Label htmlFor="g-tags">Tags (separados por coma)</Label>
          <Input
            id="g-tags"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder="bariloche, regalos"
          />
        </div>

        <FieldError>{error ?? apiError}</FieldError>

        <Button type="submit" className="w-full" loading={create.isPending || update.isPending}>
          Guardar
        </Button>
      </form>
    </Modal>
  );
}
