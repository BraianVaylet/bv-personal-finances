import { useQuery } from '@tanstack/react-query';
import { LogOut, Tags } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/useAuth';
import { ThemeToggle } from '../components/ThemeToggle';
import { Button, Card } from '../components/ui';
import { api } from '../lib/apiClient';

interface Health {
  ok: boolean;
  db: string;
}

export function Home() {
  const { user, logout } = useAuth();
  const { data } = useQuery({ queryKey: ['health'], queryFn: () => api.get<Health>('/health') });
  const dbOk = data?.ok === true;

  return (
    <main className="mx-auto flex min-h-full max-w-md flex-col gap-6 px-5 py-10">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary font-bold text-on-primary">
            BV
          </div>
          <div>
            <h1 className="font-semibold text-fg text-lg leading-tight">BV Finanzas</h1>
            <p className="text-dim text-xs">Hola, {user?.alias}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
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

      <Link to="/catalog" className="block">
        <Card className="flex items-center gap-3 transition-colors hover:bg-surface-2">
          <Tags size={20} className="text-primary" />
          <div>
            <h2 className="font-semibold text-fg">Catálogos</h2>
            <p className="text-muted text-sm">Categorías, subcategorías y tarjetas.</p>
          </div>
        </Card>
      </Link>

      <Card>
        <h3 className="mb-3 font-medium text-muted text-sm uppercase tracking-wide">Estado API</h3>
        <div className="flex items-center gap-2">
          <span
            className={`inline-block h-2.5 w-2.5 rounded-full ${dbOk ? 'bg-ok' : 'bg-danger'}`}
            aria-hidden
          />
          <span className="text-fg text-sm">
            MongoDB: <strong>{data?.db ?? '—'}</strong>
          </span>
        </div>
      </Card>
    </main>
  );
}
