import { formatYearMonth, toMinor } from '@bv/shared';
import { ArrowLeft } from 'lucide-react';
import { type FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AmountInput, minorToInput } from '../components/AmountInput';
import { SummaryCard, SummaryCardSkeleton } from '../components/SummaryCard';
import { Button, Card, EmptyState, FieldError, Label, Skeleton } from '../components/ui';
import { useMonths, useSelectedMonth, useUpdateMonth } from '../hooks/useMonths';
import { useSummary } from '../hooks/useSummary';

/** Placeholder de la página completa: tabla resumen + formulario de resto manual. */
function SummarySkeleton() {
  return (
    <>
      <SummaryCardSkeleton />
      <Card className="space-y-3">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-4 w-full" />
        <div className="flex gap-3">
          <Skeleton className="h-11 flex-1 rounded-lg" />
          <Skeleton className="h-11 flex-1 rounded-lg" />
        </div>
        <Skeleton className="h-11 w-full rounded-lg" />
      </Card>
      <Skeleton className="h-11 w-full rounded-lg" />
    </>
  );
}

export function Summary() {
  const [month] = useSelectedMonth();
  const { data: months, isPending: monthsPending } = useMonths();
  const current = months?.find((m) => m.yearMonth === month);
  const monthExists = !!current;
  const { data: summary, isLoading } = useSummary(month, monthExists);
  const updateMonth = useUpdateMonth();

  const [ars, setArs] = useState('');
  const [usd, setUsd] = useState('');
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!current) return;
    setArs(minorToInput(current.restoManualArs));
    setUsd(minorToInput(current.restoManualUsd));
  }, [current]);

  function saveResto(e: FormEvent) {
    e.preventDefault();
    setError(undefined);
    try {
      updateMonth.mutate({
        yearMonth: month,
        restoManualArs: toMinor(ars),
        restoManualUsd: toMinor(usd),
      });
    } catch {
      setError('Monto inválido.');
    }
  }

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col gap-5 px-5 py-8">
      <header className="flex items-center gap-3">
        <Link to="/" aria-label="Volver" className="text-muted hover:text-fg">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="font-semibold text-fg text-lg leading-tight">Resumen</h1>
          <p className="text-dim text-xs capitalize">{formatYearMonth(month)}</p>
        </div>
      </header>

      {monthsPending ? (
        <SummarySkeleton />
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
      ) : isLoading || !summary ? (
        <SummarySkeleton />
      ) : (
        <>
          <SummaryCard summary={summary} />

          <Card className="space-y-3">
            <h2 className="font-semibold text-fg">Resto manual</h2>
            <p className="text-muted text-sm">
              El valor real al revisar billeteras y cuentas. Alimenta el "Sobrante" del próximo mes.
            </p>
            <form onSubmit={saveResto} className="space-y-3">
              <div className="flex gap-3">
                <div className="flex-1">
                  <Label htmlFor="r-ars">ARS</Label>
                  <AmountInput id="r-ars" value={ars} onChange={setArs} />
                </div>
                <div className="flex-1">
                  <Label htmlFor="r-usd">USD</Label>
                  <AmountInput id="r-usd" value={usd} onChange={setUsd} />
                </div>
              </div>
              <FieldError>{error}</FieldError>
              <Button type="submit" className="w-full" loading={updateMonth.isPending}>
                Guardar resto manual
              </Button>
            </form>
          </Card>

          <Button
            variant="secondary"
            onClick={() =>
              updateMonth.mutate({
                yearMonth: month,
                status: current.status === 'closed' ? 'open' : 'closed',
              })
            }
            loading={updateMonth.isPending}
          >
            {current.status === 'closed' ? 'Reabrir mes' : 'Cerrar mes'}
          </Button>
        </>
      )}
    </main>
  );
}
