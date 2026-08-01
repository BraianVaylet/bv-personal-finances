import type { Month, Summary, Todo } from '@bv/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Home } from './Home';

const YM = '2026-07';

const months: Month[] = [
  {
    yearMonth: YM,
    status: 'open',
    restoManualArs: 0,
    restoManualUsd: 0,
    note: null,
    closedAt: null,
    createdAt: 0,
  },
];

const zero = { ars: 0, usd: 0 };
const summary: Summary = {
  ingresos: zero,
  gastos: zero,
  tarjeta: zero,
  restoAuto: zero,
  restoManual: zero,
};

const todo = (id: string, done: boolean): Todo => ({
  id,
  title: `Tarea ${id}`,
  notes: null,
  done,
  doneAt: done ? 1 : null,
  sort: 0,
  createdAt: 0,
});

let todos: Todo[];

vi.mock('../lib/apiClient', () => ({
  ApiError: Error,
  api: {
    get: vi.fn((path: string) => {
      if (path === '/auth/me') return Promise.resolve({ user: { id: 'u1', alias: 'braian' } });
      if (path === '/months') return Promise.resolve({ months });
      if (path === `/months/${YM}/summary`) return Promise.resolve({ summary });
      if (path === '/todos') return Promise.resolve({ todos });
      return Promise.reject(new Error(`unexpected GET ${path}`));
    }),
    post: vi.fn(),
  },
}));

function renderHome() {
  localStorage.setItem('bv-month', YM);
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <Home />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Home — aviso de pendientes', () => {
  beforeEach(() => localStorage.clear());

  it('avisa cuántos pendientes quedan sin completar y linkea a /todos', async () => {
    todos = [todo('t1', false), todo('t2', false), todo('t3', true)];
    renderHome();

    const aviso = await screen.findByText('Tenés 2 pendientes por completar.');
    expect(aviso.closest('a')).toHaveAttribute('href', '/todos');
  });

  it('usa el singular cuando queda uno solo', async () => {
    todos = [todo('t1', false), todo('t2', true)];
    renderHome();
    expect(await screen.findByText('Tenés 1 pendiente por completar.')).toBeInTheDocument();
  });

  it('no avisa si están todos completos', async () => {
    todos = [todo('t1', true)];
    renderHome();
    // Espera a que la Home termine de cargar antes de dar por ausente el aviso.
    await screen.findByText('Pendientes');
    expect(screen.queryByText(/por completar/)).not.toBeInTheDocument();
  });

  it('no avisa si no hay pendientes cargados', async () => {
    todos = [];
    renderHome();
    await screen.findByText('Pendientes');
    expect(screen.queryByText(/por completar/)).not.toBeInTheDocument();
  });
});
