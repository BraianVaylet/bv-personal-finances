import { type Income, type IncomeType, type Member, fromMinor, toMinor } from '@bv/shared';
import { type FormEvent, useEffect, useState } from 'react';
import { useIncomeMutations } from '../hooks/useIncomes';
import { ApiError } from '../lib/apiClient';
import { Button, FieldError, Input, Label, Modal } from './ui';

const SELECT_CLS =
  'h-11 w-full rounded-lg border border-border bg-surface px-3 text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

interface IncomeFormProps {
  open: boolean;
  yearMonth: string;
  type: IncomeType;
  members: Member[];
  income?: Income | null;
  onClose: () => void;
}

export function IncomeForm({ open, yearMonth, type, members, income, onClose }: IncomeFormProps) {
  const { create, update, remove } = useIncomeMutations(yearMonth);
  const editing = !!income;

  const [member, setMember] = useState('');
  const [description, setDescription] = useState('');
  const [ars, setArs] = useState('');
  const [usd, setUsd] = useState('');
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!open) return;
    setError(undefined);
    setMember(income?.member ?? members[0]?.key ?? '');
    setDescription(income?.description ?? '');
    setArs(income ? String(fromMinor(income.amountArs)) : '');
    setUsd(income ? String(fromMinor(income.amountUsd)) : '');
  }, [open, income, members]);

  const apiError =
    (create.error instanceof ApiError && create.error.message) ||
    (update.error instanceof ApiError && update.error.message) ||
    undefined;

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    let amountArs: number;
    let amountUsd: number;
    try {
      amountArs = toMinor(ars);
      amountUsd = toMinor(usd);
    } catch {
      setError('Monto inválido.');
      return;
    }
    if (amountArs <= 0 && amountUsd <= 0) {
      setError('Ingresá un monto en ARS o USD.');
      return;
    }
    if (editing && income) {
      update.mutate(
        {
          id: income.id,
          amountArs,
          amountUsd,
          ...(type === 'salary' ? { member } : { description }),
        },
        { onSuccess: onClose },
      );
    } else {
      create.mutate(
        {
          type,
          amountArs,
          amountUsd,
          ...(type === 'salary' ? { member } : { description }),
        },
        { onSuccess: onClose },
      );
    }
  }

  const title = type === 'salary' ? 'Sueldo' : 'Otro ingreso';

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${editing ? 'Editar' : 'Nuevo'} ${title.toLowerCase()}`}
    >
      <form onSubmit={submit} className="space-y-3">
        {type === 'salary' ? (
          <div>
            <Label htmlFor="i-member">Persona</Label>
            <select
              id="i-member"
              className={SELECT_CLS}
              value={member}
              onChange={(e) => setMember(e.target.value)}
            >
              {members.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div>
            <Label htmlFor="i-desc">Descripción</Label>
            <Input
              id="i-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>
        )}

        <div className="flex gap-3">
          <div className="flex-1">
            <Label htmlFor="i-ars">ARS</Label>
            <Input
              id="i-ars"
              inputMode="decimal"
              placeholder="0,00"
              value={ars}
              onChange={(e) => setArs(e.target.value)}
            />
          </div>
          <div className="flex-1">
            <Label htmlFor="i-usd">USD</Label>
            <Input
              id="i-usd"
              inputMode="decimal"
              placeholder="0,00"
              value={usd}
              onChange={(e) => setUsd(e.target.value)}
            />
          </div>
        </div>

        <FieldError>{error ?? apiError}</FieldError>

        <div className="flex gap-2 pt-1">
          {editing && income && (
            <Button
              type="button"
              variant="danger"
              loading={remove.isPending}
              onClick={() => remove.mutate(income.id, { onSuccess: onClose })}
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
