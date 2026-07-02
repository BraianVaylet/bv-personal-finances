import { type DollarSale, type Income, formatYearMonth } from '@bv/shared';
import { ArrowLeft, Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { DollarSaleForm } from '../components/DollarSaleForm';
import { IncomeForm } from '../components/IncomeForm';
import { MoneyText } from '../components/MoneyText';
import { Alert, Button, Card, EmptyState, SkeletonRows } from '../components/ui';
import { useCatalog } from '../hooks/useCatalog';
import { useDollarSales } from '../hooks/useDollarSales';
import { useIncomes } from '../hooks/useIncomes';
import { useMonths, useSelectedMonth } from '../hooks/useMonths';

/** Placeholder de las tres secciones mientras cargan meses o ingresos. */
function IncomesSkeleton() {
  return (
    <>
      {['Sueldos', 'Otros ingresos', 'Venta de dólares'].map((title) => (
        <section key={title} className="space-y-2">
          <div className="flex h-9 items-center">
            <h2 className="font-semibold text-fg">{title}</h2>
          </div>
          <Card className="p-0">
            <SkeletonRows rows={2} />
          </Card>
        </section>
      ))}
    </>
  );
}

export function Incomes() {
  const [month] = useSelectedMonth();
  const { data: months, isPending: monthsPending } = useMonths();
  const currentMonth = months?.find((m) => m.yearMonth === month);
  const monthExists = !!currentMonth;
  const monthClosed = currentMonth?.status === 'closed';
  const { data: catalog } = useCatalog();
  const { data: incomes, isLoading } = useIncomes(month, monthExists);
  const { data: sales } = useDollarSales(month, monthExists);

  const [salaryForm, setSalaryForm] = useState<{ open: boolean; item: Income | null }>({
    open: false,
    item: null,
  });
  const [otherForm, setOtherForm] = useState<{ open: boolean; item: Income | null }>({
    open: false,
    item: null,
  });
  const [saleForm, setSaleForm] = useState<{ open: boolean; item: DollarSale | null }>({
    open: false,
    item: null,
  });

  const memberByKey = useMemo(
    () => new Map((catalog?.members ?? []).map((m) => [m.key, m])),
    [catalog],
  );
  const salaries = (incomes ?? []).filter((i) => i.type === 'salary');
  const others = (incomes ?? []).filter((i) => i.type === 'other');
  const members = catalog?.members ?? [];

  const editGuard = (fn: () => void) => () => {
    if (!monthClosed) fn();
  };

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col gap-5 px-5 py-8">
      <header className="flex items-center gap-3">
        <Link to="/" aria-label="Volver" className="text-muted hover:text-fg">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="font-semibold text-fg text-lg leading-tight">Ingresos</h1>
          <p className="text-dim text-xs capitalize">{formatYearMonth(month)}</p>
        </div>
      </header>

      {monthsPending ? (
        <IncomesSkeleton />
      ) : !monthExists ? (
        <EmptyState
          title="Mes sin crear"
          description="Creá este mes desde el inicio."
          action={
            <Link to="/" className="text-primary text-sm hover:underline">
              Ir al inicio
            </Link>
          }
        />
      ) : isLoading ? (
        <IncomesSkeleton />
      ) : (
        <>
          {monthClosed && (
            <Alert tone="warning">
              Mes cerrado. Reabrilo desde el Resumen para modificar los ingresos.
            </Alert>
          )}

          {/* Sueldos */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-fg">Sueldos</h2>
              {!monthClosed && (
                <Button size="sm" onClick={() => setSalaryForm({ open: true, item: null })}>
                  <Plus size={16} /> Nuevo
                </Button>
              )}
            </div>
            <Card className="p-0">
              {salaries.length === 0 ? (
                <p className="px-4 py-6 text-center text-muted text-sm">Sin sueldos cargados.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {salaries.map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={editGuard(() => setSalaryForm({ open: true, item: s }))}
                        className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-surface-2"
                      >
                        <span className="text-fg">
                          {memberByKey.get(s.member ?? '')?.label ?? s.member}
                        </span>
                        <span className="flex gap-3 text-sm">
                          <MoneyText amount={s.amountArs} currency="ARS" className="text-fg" />
                          {s.amountUsd > 0 && (
                            <MoneyText amount={s.amountUsd} currency="USD" className="text-muted" />
                          )}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>

          {/* Otros ingresos */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-fg">Otros ingresos</h2>
              {!monthClosed && (
                <Button size="sm" onClick={() => setOtherForm({ open: true, item: null })}>
                  <Plus size={16} /> Nuevo
                </Button>
              )}
            </div>
            <Card className="p-0">
              {others.length === 0 ? (
                <p className="px-4 py-6 text-center text-muted text-sm">Sin otros ingresos.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {others.map((o) => (
                    <li key={o.id}>
                      <button
                        type="button"
                        onClick={editGuard(() => setOtherForm({ open: true, item: o }))}
                        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left hover:bg-surface-2"
                      >
                        <span className="min-w-0 flex-1 truncate text-fg">
                          {o.description}
                          {o.source === 'carryover' && (
                            <span className="ml-1 text-dim text-xs">(carryover)</span>
                          )}
                        </span>
                        <span className="flex gap-3 text-sm">
                          <MoneyText amount={o.amountArs} currency="ARS" className="text-fg" />
                          {o.amountUsd > 0 && (
                            <MoneyText amount={o.amountUsd} currency="USD" className="text-muted" />
                          )}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>

          {/* Venta de dólares */}
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold text-fg">Venta de dólares</h2>
              {!monthClosed && (
                <Button size="sm" onClick={() => setSaleForm({ open: true, item: null })}>
                  <Plus size={16} /> Nueva
                </Button>
              )}
            </div>
            <Card className="p-0">
              {!sales || sales.length === 0 ? (
                <p className="px-4 py-6 text-center text-muted text-sm">Sin ventas cargadas.</p>
              ) : (
                <ul className="divide-y divide-border">
                  {sales.map((s) => (
                    <li key={s.id}>
                      <button
                        type="button"
                        onClick={editGuard(() => setSaleForm({ open: true, item: s }))}
                        className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-surface-2"
                      >
                        <span className="text-sm">
                          <MoneyText amount={s.usdAmount} currency="USD" className="text-fg" />
                          <span className="text-dim"> → </span>
                          <MoneyText amount={s.arsObtained} currency="ARS" className="text-fg" />
                        </span>
                        <span className="text-dim text-xs">{s.price} ARS/USD</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </section>
        </>
      )}

      {monthExists && (
        <>
          <IncomeForm
            open={salaryForm.open}
            yearMonth={month}
            type="salary"
            members={members}
            income={salaryForm.item}
            onClose={() => setSalaryForm({ open: false, item: null })}
          />
          <IncomeForm
            open={otherForm.open}
            yearMonth={month}
            type="other"
            members={members}
            income={otherForm.item}
            onClose={() => setOtherForm({ open: false, item: null })}
          />
          <DollarSaleForm
            open={saleForm.open}
            yearMonth={month}
            sale={saleForm.item}
            onClose={() => setSaleForm({ open: false, item: null })}
          />
        </>
      )}
    </main>
  );
}
