import { formatMoney, formatYearMonth } from '@bv/shared';
import { ArrowLeft } from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { BarChart } from '../components/BarChart';
import { DonutChart, type DonutSlice } from '../components/DonutChart';
import { MoneyText } from '../components/MoneyText';
import { StatTile } from '../components/StatTile';
import { Card, EmptyState, Spinner } from '../components/ui';
import { useCatalog } from '../hooks/useCatalog';
import { useMonths, useSelectedMonth } from '../hooks/useMonths';
import { useByCategory } from '../hooks/useReports';
import { useSummary } from '../hooks/useSummary';
import { useTrend } from '../hooks/useTrend';

const PALETTE = ['#C96442', '#30A46C', '#0091FF', '#8E4EC6', '#12A594', '#F5A623', '#7B8497'];
const monthShort = (ym: string) => `${ym.slice(5)}/${ym.slice(2, 4)}`;

export function Dashboard() {
  const [month] = useSelectedMonth();
  const { data: months } = useMonths();
  const monthExists = months?.some((m) => m.yearMonth === month) ?? false;
  const { data: catalog } = useCatalog();
  const { data: summary } = useSummary(month, monthExists);
  const { data: byCat } = useByCategory(month, monthExists);
  const { data: trend } = useTrend(monthExists);

  const catById = useMemo(
    () => new Map((catalog?.categories ?? []).map((c) => [c.id, c])),
    [catalog],
  );

  // Donut: top 6 categorías por ARS + "Otros".
  const slices: DonutSlice[] = useMemo(() => {
    const sorted = [...(byCat ?? [])].filter((t) => t.ars > 0).sort((a, b) => b.ars - a.ars);
    const top = sorted.slice(0, 6).map((t, i) => ({
      label: catById.get(t.categoryId)?.label ?? 'Categoría',
      value: t.ars,
      color: PALETTE[i] ?? '#7B8497',
    }));
    const rest = sorted.slice(6).reduce((s, t) => s + t.ars, 0);
    if (rest > 0) top.push({ label: 'Otros', value: rest, color: '#7B8497' });
    return top;
  }, [byCat, catById]);

  const bars = (trend ?? []).map((p) => ({ label: monthShort(p.yearMonth), value: p.gastosArs }));

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col gap-5 px-5 py-8">
      <header className="flex items-center gap-3">
        <Link to="/" aria-label="Volver" className="text-muted hover:text-fg">
          <ArrowLeft size={20} />
        </Link>
        <div>
          <h1 className="font-semibold text-fg text-lg leading-tight">Dashboard</h1>
          <p className="text-dim text-xs capitalize">{formatYearMonth(month)}</p>
        </div>
      </header>

      {!monthExists ? (
        <EmptyState
          title="Mes sin crear"
          description="Creá este mes desde el inicio."
          action={
            <Link to="/" className="text-primary text-sm hover:underline">
              Ir al inicio
            </Link>
          }
        />
      ) : !summary ? (
        <Spinner />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-3">
            <StatTile
              label="Ingresos"
              sub={<MoneyText amount={summary.ingresos.usd} currency="USD" />}
            >
              <MoneyText amount={summary.ingresos.ars} currency="ARS" />
            </StatTile>
            <StatTile label="Gastos" sub={<MoneyText amount={summary.gastos.usd} currency="USD" />}>
              <MoneyText amount={summary.gastos.ars} currency="ARS" />
            </StatTile>
            <StatTile
              label="Resto"
              sub={<MoneyText amount={summary.restoAuto.usd} currency="USD" />}
            >
              <span className={summary.restoAuto.ars >= 0 ? 'text-ok' : 'text-danger'}>
                {formatMoney(summary.restoAuto.ars, 'ARS')}
              </span>
            </StatTile>
            <StatTile
              label="Tarjeta (próx. mes)"
              sub={<MoneyText amount={summary.tarjeta.usd} currency="USD" />}
            >
              <MoneyText amount={summary.tarjeta.ars} currency="ARS" />
            </StatTile>
          </div>

          <section className="space-y-2">
            <h2 className="font-semibold text-fg">Gastos por categoría (ARS)</h2>
            <Card>
              <DonutChart data={slices} />
            </Card>
          </section>

          <section className="space-y-2">
            <h2 className="font-semibold text-fg">Gastos mes a mes (ARS)</h2>
            <Card>
              <BarChart data={bars} />
            </Card>
          </section>
        </>
      )}
    </main>
  );
}
