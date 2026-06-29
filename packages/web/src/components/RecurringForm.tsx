import {
  type Catalog,
  type Currency,
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  type PaymentMethod,
  type RecurringExpense,
  fromMinor,
  toMinor,
} from '@bv/shared';
import { type FormEvent, useEffect, useState } from 'react';
import { useRecurringMutations } from '../hooks/useRecurring';
import { ApiError } from '../lib/apiClient';
import { CurrencyToggle } from './CurrencyToggle';
import { Button, FieldError, Input, Label, Modal } from './ui';

const SELECT_CLS =
  'h-11 w-full rounded-lg border border-border bg-surface px-3 text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

interface RecurringFormProps {
  open: boolean;
  catalog: Catalog;
  item?: RecurringExpense | null;
  onClose: () => void;
}

export function RecurringForm({ open, catalog, item, onClose }: RecurringFormProps) {
  const { create, update, remove } = useRecurringMutations();
  const editing = !!item;

  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('ARS');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('efectivo');
  const [cardId, setCardId] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [tag, setTag] = useState('');
  const [description, setDescription] = useState('');
  const [active, setActive] = useState(true);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!open) return;
    setError(undefined);
    setCategoryId(item?.categoryId ?? catalog.categories[0]?.id ?? '');
    setSubcategoryId(item?.subcategoryId ?? '');
    setAmount(item ? String(fromMinor(item.amount)) : '');
    setCurrency(item?.currency ?? 'ARS');
    setPaymentMethod(item?.paymentMethod ?? 'efectivo');
    setCardId(item?.cardId ?? '');
    setPaidBy(item?.paidBy ?? catalog.members[0]?.key ?? '');
    setTag(item?.tag ?? '');
    setDescription(item?.description ?? '');
    setActive(item?.active ?? true);
  }, [open, item, catalog]);

  const subcategories = catalog.subcategories.filter((s) => s.categoryId === categoryId);
  const apiError =
    (create.error instanceof ApiError && create.error.message) ||
    (update.error instanceof ApiError && update.error.message) ||
    undefined;

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    let amountMinor: number;
    try {
      amountMinor = toMinor(amount);
    } catch {
      setError('Monto inválido.');
      return;
    }
    if (amountMinor <= 0) {
      setError('El monto debe ser mayor a 0.');
      return;
    }
    const base = {
      categoryId,
      amount: amountMinor,
      currency,
      paidBy,
      paymentMethod,
      active,
    };
    if (editing && item) {
      update.mutate(
        {
          id: item.id,
          ...base,
          subcategoryId: subcategoryId || null,
          cardId: paymentMethod === 'credito' ? cardId || null : null,
          tag: tag || null,
          description: description || null,
        },
        { onSuccess: onClose },
      );
    } else {
      create.mutate(
        {
          ...base,
          subcategoryId: subcategoryId || undefined,
          cardId: paymentMethod === 'credito' ? cardId || undefined : undefined,
          tag: tag || undefined,
          description: description || undefined,
        },
        { onSuccess: onClose },
      );
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={editing ? 'Editar recurrente' : 'Nuevo recurrente'}>
      <form onSubmit={submit} className="space-y-3">
        <div className="flex gap-3">
          <div className="flex-1">
            <Label htmlFor="rc-amount">Monto</Label>
            <Input
              id="rc-amount"
              inputMode="decimal"
              placeholder="0,00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="rc-currency">Moneda</Label>
            <div className="pt-1">
              <CurrencyToggle value={currency} onChange={setCurrency} />
            </div>
          </div>
        </div>

        <div>
          <Label htmlFor="rc-cat">Categoría</Label>
          <select
            id="rc-cat"
            className={SELECT_CLS}
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setSubcategoryId('');
            }}
          >
            {catalog.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.emoji ? `${c.emoji} ` : ''}
                {c.label}
              </option>
            ))}
          </select>
        </div>

        {subcategories.length > 0 && (
          <div>
            <Label htmlFor="rc-sub">Subcategoría</Label>
            <select
              id="rc-sub"
              className={SELECT_CLS}
              value={subcategoryId}
              onChange={(e) => setSubcategoryId(e.target.value)}
            >
              <option value="">—</option>
              {subcategories.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex gap-3">
          <div className="flex-1">
            <Label htmlFor="rc-method">Medio de pago</Label>
            <select
              id="rc-method"
              className={SELECT_CLS}
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {PAYMENT_METHOD_LABELS[m]}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1">
            <Label htmlFor="rc-paidby">Paga</Label>
            <select
              id="rc-paidby"
              className={SELECT_CLS}
              value={paidBy}
              onChange={(e) => setPaidBy(e.target.value)}
            >
              {catalog.members.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {paymentMethod === 'credito' && (
          <div>
            <Label htmlFor="rc-card">Tarjeta</Label>
            <select
              id="rc-card"
              className={SELECT_CLS}
              value={cardId}
              onChange={(e) => setCardId(e.target.value)}
            >
              <option value="">Elegí una tarjeta…</option>
              {catalog.cards.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <Label htmlFor="rc-desc">Detalle (opcional)</Label>
          <Input
            id="rc-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <label className="flex items-center gap-2 text-fg text-sm">
          <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
          Activo (se carga al crear un mes)
        </label>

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
