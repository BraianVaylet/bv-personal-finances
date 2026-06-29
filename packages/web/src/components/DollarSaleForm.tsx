import { type DollarSale, currentYearMonth, fromMinor, toMinor } from '@bv/shared';
import { type FormEvent, useEffect, useState } from 'react';
import { useDollarSaleMutations } from '../hooks/useDollarSales';
import { ApiError } from '../lib/apiClient';
import { Button, FieldError, Input, Label, Modal } from './ui';

const pad = (n: number) => String(n).padStart(2, '0');
const epochToInput = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const inputToEpoch = (s: string) => new Date(`${s}T12:00:00`).getTime();

interface DollarSaleFormProps {
  open: boolean;
  yearMonth: string;
  sale?: DollarSale | null;
  onClose: () => void;
}

export function DollarSaleForm({ open, yearMonth, sale, onClose }: DollarSaleFormProps) {
  const { create, update, remove } = useDollarSaleMutations(yearMonth);
  const editing = !!sale;

  const [date, setDate] = useState('');
  const [usd, setUsd] = useState('');
  const [ars, setArs] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!open) return;
    setError(undefined);
    setDate(
      sale
        ? epochToInput(sale.date)
        : yearMonth === currentYearMonth()
          ? epochToInput(Date.now())
          : `${yearMonth}-01`,
    );
    setUsd(sale ? String(fromMinor(sale.usdAmount)) : '');
    setArs(sale ? String(fromMinor(sale.arsObtained)) : '');
    setNote(sale?.note ?? '');
  }, [open, sale, yearMonth]);

  const apiError =
    (create.error instanceof ApiError && create.error.message) ||
    (update.error instanceof ApiError && update.error.message) ||
    undefined;

  // Vista previa del precio (ARS por USD).
  let preview = 0;
  try {
    const u = toMinor(usd);
    const a = toMinor(ars);
    preview = u > 0 ? Math.round((a / u) * 100) / 100 : 0;
  } catch {
    preview = 0;
  }

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    let usdAmount: number;
    let arsObtained: number;
    try {
      usdAmount = toMinor(usd);
      arsObtained = toMinor(ars);
    } catch {
      setError('Monto inválido.');
      return;
    }
    if (usdAmount <= 0 || arsObtained <= 0) {
      setError('Ingresá los dólares vendidos y los pesos obtenidos.');
      return;
    }
    const body = { date: inputToEpoch(date), usdAmount, arsObtained, note: note || undefined };
    if (editing && sale) {
      update.mutate({ id: sale.id, ...body, note: note || null }, { onSuccess: onClose });
    } else {
      create.mutate(body, { onSuccess: onClose });
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Editar venta de dólares' : 'Nueva venta de dólares'}
    >
      <form onSubmit={submit} className="space-y-3">
        <div>
          <Label htmlFor="d-date">Fecha</Label>
          <Input
            id="d-date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
        </div>
        <div className="flex gap-3">
          <div className="flex-1">
            <Label htmlFor="d-usd">USD vendidos</Label>
            <Input
              id="d-usd"
              inputMode="decimal"
              placeholder="0,00"
              value={usd}
              onChange={(e) => setUsd(e.target.value)}
            />
          </div>
          <div className="flex-1">
            <Label htmlFor="d-ars">ARS obtenidos</Label>
            <Input
              id="d-ars"
              inputMode="decimal"
              placeholder="0,00"
              value={ars}
              onChange={(e) => setArs(e.target.value)}
            />
          </div>
        </div>
        <p className="text-dim text-xs">
          Precio estimado: <strong>{preview ? `${preview} ARS/USD` : '—'}</strong>
        </p>
        <div>
          <Label htmlFor="d-note">Nota (opcional)</Label>
          <Input id="d-note" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>

        <FieldError>{error ?? apiError}</FieldError>

        <div className="flex gap-2 pt-1">
          {editing && sale && (
            <Button
              type="button"
              variant="danger"
              loading={remove.isPending}
              onClick={() => remove.mutate(sale.id, { onSuccess: onClose })}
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
