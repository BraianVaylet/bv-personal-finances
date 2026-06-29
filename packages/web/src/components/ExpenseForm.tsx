import {
  type Catalog,
  type Currency,
  type Expense,
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  type PaymentMethod,
  currentYearMonth,
  fromMinor,
  toMinor,
} from '@bv/shared';
import { type FormEvent, useEffect, useState } from 'react';
import { useExpenseMutations } from '../hooks/useExpenses';
import { ApiError } from '../lib/apiClient';
import { CurrencyToggle } from './CurrencyToggle';
import { Button, FieldError, Input, Label, Modal } from './ui';

const SELECT_CLS =
  'h-11 w-full rounded-lg border border-border bg-surface px-3 text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';

const pad = (n: number) => String(n).padStart(2, '0');
const epochToInput = (ms: number) => {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const inputToEpoch = (s: string) => new Date(`${s}T12:00:00`).getTime();

interface ExpenseFormProps {
  open: boolean;
  yearMonth: string;
  catalog: Catalog;
  expense?: Expense | null;
  onClose: () => void;
}

export function ExpenseForm({ open, yearMonth, catalog, expense, onClose }: ExpenseFormProps) {
  const { create, update, remove } = useExpenseMutations(yearMonth);
  const editing = !!expense;

  const [date, setDate] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [subcategoryId, setSubcategoryId] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<Currency>('ARS');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('efectivo');
  const [cardId, setCardId] = useState('');
  const [paidBy, setPaidBy] = useState('');
  const [tag, setTag] = useState('');
  const [description, setDescription] = useState('');
  const [localError, setLocalError] = useState<string>();

  // (Re)inicializa el formulario al abrir.
  useEffect(() => {
    if (!open) return;
    setLocalError(undefined);
    if (expense) {
      setDate(epochToInput(expense.date));
      setCategoryId(expense.categoryId);
      setSubcategoryId(expense.subcategoryId ?? '');
      setAmount(String(fromMinor(expense.amount)));
      setCurrency(expense.currency);
      setPaymentMethod(expense.paymentMethod);
      setCardId(expense.cardId ?? '');
      setPaidBy(expense.paidBy);
      setTag(expense.tag ?? '');
      setDescription(expense.description ?? '');
    } else {
      setDate(yearMonth === currentYearMonth() ? epochToInput(Date.now()) : `${yearMonth}-01`);
      setCategoryId(catalog.categories[0]?.id ?? '');
      setSubcategoryId('');
      setAmount('');
      setCurrency('ARS');
      setPaymentMethod('efectivo');
      setCardId('');
      setPaidBy(catalog.members[0]?.key ?? '');
      setTag('');
      setDescription('');
    }
  }, [open, expense, yearMonth, catalog]);

  const subcategories = catalog.subcategories.filter((s) => s.categoryId === categoryId);
  const mutation = editing ? update : create;
  const apiError = mutation.error instanceof ApiError ? mutation.error.message : undefined;

  function submit(e: FormEvent) {
    e.preventDefault();
    setLocalError(undefined);
    let amountMinor: number;
    try {
      amountMinor = toMinor(amount);
    } catch {
      setLocalError('Monto inválido.');
      return;
    }
    if (amountMinor <= 0) {
      setLocalError('El monto debe ser mayor a 0.');
      return;
    }
    const base = {
      date: inputToEpoch(date),
      categoryId,
      amount: amountMinor,
      currency,
      paidBy,
      paymentMethod,
    };
    if (editing && expense) {
      update.mutate(
        {
          id: expense.id,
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
    <Modal open={open} onClose={onClose} title={editing ? 'Editar gasto' : 'Nuevo gasto'}>
      <form onSubmit={submit} className="space-y-3">
        <div className="flex gap-3">
          <div className="flex-1">
            <Label htmlFor="e-date">Fecha</Label>
            <Input
              id="e-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="e-currency">Moneda</Label>
            <div className="pt-1">
              <CurrencyToggle value={currency} onChange={setCurrency} />
            </div>
          </div>
        </div>

        <div>
          <Label htmlFor="e-amount">Monto</Label>
          <Input
            id="e-amount"
            inputMode="decimal"
            placeholder="0,00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>

        <div>
          <Label htmlFor="e-cat">Categoría</Label>
          <select
            id="e-cat"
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
            <Label htmlFor="e-sub">Subcategoría</Label>
            <select
              id="e-sub"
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
            <Label htmlFor="e-method">Medio de pago</Label>
            <select
              id="e-method"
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
            <Label htmlFor="e-paidby">Pagó</Label>
            <select
              id="e-paidby"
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
            <Label htmlFor="e-card">Tarjeta</Label>
            <select
              id="e-card"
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

        <div className="flex gap-3">
          <div className="flex-1">
            <Label htmlFor="e-tag">Tag (opcional)</Label>
            <Input id="e-tag" value={tag} onChange={(e) => setTag(e.target.value)} />
          </div>
        </div>

        <div>
          <Label htmlFor="e-desc">Detalle (opcional)</Label>
          <Input id="e-desc" value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>

        <FieldError>{localError ?? apiError}</FieldError>

        <div className="flex gap-2 pt-1">
          {editing && expense && (
            <Button
              type="button"
              variant="danger"
              loading={remove.isPending}
              onClick={() => remove.mutate(expense.id, { onSuccess: onClose })}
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
