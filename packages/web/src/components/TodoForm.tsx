import type { Todo } from '@bv/shared';
import { type FormEvent, useEffect, useState } from 'react';
import { useTodoMutations } from '../hooks/useTodos';
import { ApiError } from '../lib/apiClient';
import { Button, FieldError, Input, Label, Modal } from './ui';

interface TodoFormProps {
  open: boolean;
  item?: Todo | null;
  onClose: () => void;
}

export function TodoForm({ open, item, onClose }: TodoFormProps) {
  const { create, update, remove } = useTodoMutations();
  const editing = !!item;

  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!open) return;
    setError(undefined);
    setTitle(item?.title ?? '');
    setNotes(item?.notes ?? '');
  }, [open, item]);

  const apiError =
    (create.error instanceof ApiError && create.error.message) ||
    (update.error instanceof ApiError && update.error.message) ||
    (remove.error instanceof ApiError && remove.error.message) ||
    undefined;

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Escribí la tarea.');
      return;
    }
    const cleanNotes = notes.trim();
    if (editing && item) {
      update.mutate(
        { id: item.id, title: cleanTitle, notes: cleanNotes || null },
        { onSuccess: onClose },
      );
    } else {
      create.mutate({ title: cleanTitle, notes: cleanNotes || undefined }, { onSuccess: onClose });
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Editar pendiente' : 'Nuevo pendiente'}>
      <form onSubmit={submit} className="space-y-3">
        <div>
          <Label htmlFor="td-title">Tarea</Label>
          <Input
            id="td-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={120}
            placeholder="Pagar la luz"
            required
          />
        </div>

        <div>
          <Label htmlFor="td-notes">Detalle (opcional)</Label>
          <Input
            id="td-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            maxLength={500}
          />
        </div>

        <FieldError>{error ?? apiError}</FieldError>

        <div className="flex gap-2 pt-1">
          {editing && item && (
            <Button
              type="button"
              variant="danger"
              loading={remove.isPending}
              onClick={() => remove.mutate(item.id, { onSuccess: onClose })}
            >
              Borrar
            </Button>
          )}
          <Button type="submit" className="flex-1" loading={create.isPending || update.isPending}>
            Guardar
          </Button>
        </div>
      </form>
    </Modal>
  );
}
