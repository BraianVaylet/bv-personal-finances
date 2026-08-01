import { currentYearMonth } from '@bv/shared';
import { AppHeader } from '@medano-ui/react';
import {
  BarChart3,
  LayoutDashboard,
  ListChecks,
  Receipt,
  Repeat,
  Tags,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { MonthSwitcher } from '../components/MonthSwitcher';
import { SummaryCard, SummaryCardSkeleton } from '../components/SummaryCard';
import { Alert, Card, EmptyState, Skeleton } from '../components/ui';
import { useMonths, useSelectedMonth } from '../hooks/useMonths';
import { useSummary } from '../hooks/useSummary';
import { useTodos } from '../hooks/useTodos';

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
  const { data: todos } = useTodos();

  // Los pendientes no cuelgan del mes: el aviso va arriba de todo, antes del
  // selector, para que se vea aunque estés mirando un mes viejo.
  const pending = todos?.filter((t) => !t.done).length ?? 0;

  const daysLeft = daysLeftInCurrentMonth(month);
  const showEndAlert = daysLeft !== null && daysLeft <= 3 && daysLeft >= 0;

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col gap-5 px-5 py-8">
      <AppHeader
        logo={<img src="/icon.svg" alt="" className="h-10 w-10 rounded-md" />}
        title="BV Finanzas"
        subtitle={user?.alias ? `Hola, ${user.alias}` : undefined}
        onLogout={() => logout.mutate()}
        logoutLoading={logout.isPending}
      />

      {pending > 0 && (
        <Link to="/todos" className="block">
          <Alert tone="info">
            {pending === 1
              ? 'Tenés 1 pendiente por completar.'
              : `Tenés ${pending} pendientes por completar.`}
          </Alert>
        </Link>
      )}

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

      <Link to="/todos" className="block">
        <Card className="flex items-center gap-3 transition-colors hover:bg-surface-2">
          <ListChecks size={20} className="text-primary" />
          <div>
            <h2 className="font-semibold text-fg">Pendientes</h2>
            <p className="text-muted text-sm">Checklist de tareas por hacer.</p>
          </div>
        </Card>
      </Link>

      <footer className="mt-auto pt-2 text-center text-dim text-xs">v{__APP_VERSION__}</footer>
    </main>
  );
}
