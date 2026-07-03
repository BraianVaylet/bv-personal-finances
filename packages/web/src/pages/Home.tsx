import { currentYearMonth } from '@bv/shared';
import { BarChart3, LayoutDashboard, LogOut, Receipt, Repeat, Tags, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { AccentMenu } from '../components/AccentMenu';
import { MonthSwitcher } from '../components/MonthSwitcher';
import { SummaryCard, SummaryCardSkeleton } from '../components/SummaryCard';
import { ThemeToggle } from '../components/ThemeToggle';
import { Alert, Button, Card, EmptyState, Skeleton } from '../components/ui';
import { useMonths, useSelectedMonth } from '../hooks/useMonths';
import { useSummary } from '../hooks/useSummary';

/** Días que faltan para terminar el mes (si es el mes actual). */
function daysLeftInCurrentMonth(ym: string): number | null {
  if (ym !== currentYearMonth()) return null;
  const now = new Date();
  const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return lastDay - now.getDate();
}

export function Home() {
  const { user, logout } = useAuth();
  const [month, setMonth] = useSelectedMonth();
  const { data: months, isPending: monthsPending } = useMonths();
  const current = months?.find((m) => m.yearMonth === month);
  const { data: summary } = useSummary(month, !!current);

  const daysLeft = daysLeftInCurrentMonth(month);
  const showEndAlert = daysLeft !== null && daysLeft <= 3 && daysLeft >= 0;

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col gap-5 px-5 py-8">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <img src="/icon.svg" alt="BV Finanzas" className="h-10 w-10 rounded-md" />
          <div>
            <h1 className="font-semibold text-fg text-lg leading-tight">BV Finanzas</h1>
            <p className="text-dim text-xs">Hola, {user?.alias}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <AccentMenu />
          <ThemeToggle />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => logout.mutate()}
            loading={logout.isPending}
          >
            <LogOut size={16} /> Salir
          </Button>
        </div>
      </header>

      <MonthSwitcher value={month} onChange={setMonth} />

      {showEndAlert && (
        <Alert tone="warning">
          {daysLeft === 0
            ? 'Hoy termina el mes. Cargá lo que falte y completá el resto manual.'
            : `Quedan ${daysLeft} día${daysLeft === 1 ? '' : 's'} para que termine el mes. Cargá lo que falte y completá el resto manual.`}
        </Alert>
      )}

      {monthsPending ? (
        <div className="space-y-2">
          <div className="flex h-6 items-center justify-between">
            <h2 className="font-semibold text-fg">Resumen del mes</h2>
            <Skeleton className="h-5 w-16" />
          </div>
          <SummaryCardSkeleton />
        </div>
      ) : current ? (
        <div className="space-y-2">
          <div className="flex h-6 items-center justify-between">
            <h2 className="font-semibold text-fg">Resumen del mes</h2>
            <span
              className={`rounded-md px-2 py-0.5 text-xs ${current.status === 'closed' ? 'bg-surface-2 text-muted' : 'bg-primary-soft text-primary'}`}
            >
              {current.status === 'closed' ? 'cerrado' : 'abierto'}
            </span>
          </div>
          {summary ? (
            <Link to="/summary" className="block">
              <SummaryCard summary={summary} />
            </Link>
          ) : (
            <SummaryCardSkeleton />
          )}
        </div>
      ) : (
        <EmptyState
          title="Mes sin crear"
          description="Creá este mes para empezar a cargar movimientos."
        />
      )}

      <Link to="/dashboard" className="block">
        <Card className="flex items-center gap-3 transition-colors hover:bg-surface-2">
          <LayoutDashboard size={20} className="text-primary" />
          <div>
            <h2 className="font-semibold text-fg">Dashboard</h2>
            <p className="text-muted text-sm">KPIs y gráficos del mes.</p>
          </div>
        </Card>
      </Link>

      <Link to="/expenses" className="block">
        <Card className="flex items-center gap-3 transition-colors hover:bg-surface-2">
          <Receipt size={20} className="text-primary" />
          <div>
            <h2 className="font-semibold text-fg">Gastos</h2>
            <p className="text-muted text-sm">Cargá y revisá los gastos del mes.</p>
          </div>
        </Card>
      </Link>

      <Link to="/incomes" className="block">
        <Card className="flex items-center gap-3 transition-colors hover:bg-surface-2">
          <Wallet size={20} className="text-primary" />
          <div>
            <h2 className="font-semibold text-fg">Ingresos</h2>
            <p className="text-muted text-sm">Sueldos, otros ingresos y venta de dólares.</p>
          </div>
        </Card>
      </Link>

      <Link to="/reports" className="block">
        <Card className="flex items-center gap-3 transition-colors hover:bg-surface-2">
          <BarChart3 size={20} className="text-primary" />
          <div>
            <h2 className="font-semibold text-fg">Reportes</h2>
            <p className="text-muted text-sm">Grupos, por categoría, tarjeta y tag.</p>
          </div>
        </Card>
      </Link>

      <Link to="/catalog" className="block">
        <Card className="flex items-center gap-3 transition-colors hover:bg-surface-2">
          <Tags size={20} className="text-primary" />
          <div>
            <h2 className="font-semibold text-fg">Catálogos</h2>
            <p className="text-muted text-sm">Categorías, subcategorías, tarjetas y grupos.</p>
          </div>
        </Card>
      </Link>

      <Link to="/recurring" className="block">
        <Card className="flex items-center gap-3 transition-colors hover:bg-surface-2">
          <Repeat size={20} className="text-primary" />
          <div>
            <h2 className="font-semibold text-fg">Recurrentes</h2>
            <p className="text-muted text-sm">Plantillas que se cargan cada mes.</p>
          </div>
        </Card>
      </Link>

      <footer className="mt-auto pt-2 text-center text-dim text-xs">v{__APP_VERSION__}</footer>
    </main>
  );
}
