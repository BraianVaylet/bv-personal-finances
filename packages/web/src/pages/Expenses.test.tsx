import type { Catalog, Expense, Month } from '@bv/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Expenses } from './Expenses';

const YM = '2026-07';
const at = (day: number, month: number) => new Date(2026, month - 1, day, 12).getTime();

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

const catalog: Catalog = {
  categories: [
    { id: 'cat-super', label: 'Súper', emoji: '🛒', color: null, sort: 0, archivedAt: null },
    { id: 'cat-nafta', label: 'Nafta', emoji: '⛽', color: null, sort: 1, archivedAt: null },
  ],
  subcategories: [],
  cards: [],
  members: [
    { id: 'm1', key: 'braian', label: 'Braian', color: null, sort: 0, archivedAt: null },
    { id: 'm2', key: 'mica', label: 'Mica', color: null, sort: 1, archivedAt: null },
  ],
  paymentMethods: [
    {
      id: 'pm1',
      key: 'debito',
      label: 'Débito',
      emoji: null,
      requiresCard: false,
      sort: 0,
      archivedAt: null,
    },
  ],
};

const expenses: Expense[] = [
  {
    id: 'e1',
    yearMonth: YM,
    date: at(24, 7),
    categoryId: 'cat-super',
    subcategoryId: null,
    amount: 150000,
    currency: 'ARS',
    description: 'compra grande',
    paidBy: 'braian',
    paymentMethod: 'debito',
    cardId: null,
    tag: null,
  },
  {
    id: 'e2',
    yearMonth: YM,
    date: at(3, 7),
    categoryId: 'cat-nafta',
    subcategoryId: null,
    amount: 90000,
    currency: 'ARS',
    description: 'tanque lleno',
    paidBy: 'mica',
    paymentMethod: 'debito',
    cardId: null,
    tag: null,
  },
];

vi.mock('../lib/apiClient', () => ({
  // ExpenseForm sólo lo usa en un `instanceof`; Error alcanza como stub.
  ApiError: Error,
  api: {
    get: vi.fn((path: string) => {
      if (path === '/months') return Promise.resolve({ months });
      if (path === '/catalog') return Promise.resolve(catalog);
      if (path === `/months/${YM}/expenses`) return Promise.resolve({ expenses });
      return Promise.reject(new Error(`unexpected GET ${path}`));
    }),
  },
}));

async function renderExpenses() {
  localStorage.setItem('bv-month', YM);
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <Expenses />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  // Espera a que resuelvan months + catalog + expenses.
  await screen.findByText('Súper');
}

describe('Expenses', () => {
  beforeEach(() => localStorage.clear());

  it('muestra la fecha de cada gasto al lado de la categoría', async () => {
    await renderExpenses();
    expect(screen.getByText('24/07')).toBeInTheDocument();
    expect(screen.getByText('03/07')).toBeInTheDocument();
  });

  it('filtra por quién pagó', async () => {
    await renderExpenses();
    const filtro = screen.getByLabelText('Usuario');
    expect(screen.getByText('Nafta')).toBeInTheDocument();

    fireEvent.change(filtro, { target: { value: 'braian' } });
    expect(screen.getByText('Súper')).toBeInTheDocument();
    expect(screen.queryByText('Nafta')).not.toBeInTheDocument();

    fireEvent.change(filtro, { target: { value: 'mica' } });
    expect(screen.getByText('Nafta')).toBeInTheDocument();
    expect(screen.queryByText('Súper')).not.toBeInTheDocument();

    fireEvent.change(filtro, { target: { value: '' } });
    expect(screen.getByText('Súper')).toBeInTheDocument();
    expect(screen.getByText('Nafta')).toBeInTheDocument();
  });

  it('combina el filtro de miembro con el de categoría', async () => {
    await renderExpenses();
    fireEvent.change(screen.getByLabelText('Usuario'), { target: { value: 'braian' } });
    fireEvent.change(screen.getByLabelText('Categoría'), { target: { value: 'cat-nafta' } });
    expect(screen.getByText('Sin gastos')).toBeInTheDocument();
  });
});
