import type { Todo } from '@bv/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Todos } from './Todos';

/** Epoch al mediodía (evita que el huso corra el día). */
const at = (day: number, month: number, year = 2026) =>
  new Date(year, month - 1, day, 12).getTime();

const todo = (over: Partial<Todo> & { id: string; title: string }): Todo => ({
  notes: null,
  done: false,
  doneAt: null,
  sort: 0,
  createdAt: at(24, 7),
  ...over,
});

let todos: Todo[];

// Mocks con memoria: aplican el cambio sobre `todos` para que el refetch que
// dispara cada mutación devuelva el estado nuevo (si no, la UI "revertiría").
const post = vi.fn((path: string, body?: unknown) => {
  if (path === '/todos/reorder') {
    const ids = (body as { ids: string[] }).ids;
    todos = ids.flatMap((id, sort) => {
      const t = todos.find((x) => x.id === id);
      return t ? [{ ...t, sort }] : [];
    });
    return Promise.resolve({ todos });
  }
  const created = todo({
    id: `t${todos.length + 1}`,
    title: (body as { title: string }).title,
    createdAt: Date.now(),
  });
  todos = [...todos, created];
  return Promise.resolve({ todo: created });
});

const patch = vi.fn((path: string, body?: unknown) => {
  const id = path.split('/').pop();
  todos = todos.map((t) => (t.id === id ? { ...t, ...(body as Partial<Todo>) } : t));
  return Promise.resolve({ todo: todos.find((t) => t.id === id) });
});

const del = vi.fn((path: string) => {
  const id = path.split('/').pop();
  todos = todos.filter((t) => t.id !== id);
  return Promise.resolve(undefined);
});

vi.mock('../lib/apiClient', () => ({
  // TodoForm sólo lo usa en un `instanceof`; Error alcanza como stub.
  ApiError: Error,
  api: {
    get: vi.fn((path: string) => {
      if (path === '/todos') return Promise.resolve({ todos });
      return Promise.reject(new Error(`unexpected GET ${path}`));
    }),
    post: (path: string, body?: unknown) => post(path, body),
    patch: (path: string, body?: unknown) => patch(path, body),
    del: (path: string) => del(path),
  },
}));

async function renderTodos() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <Todos />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  await screen.findByText('Pagar la luz');
}

/** Títulos tal como se ven, en el orden en que están pintados. */
const titlesInOrder = () =>
  screen.getAllByRole('listitem').map((li) => li.querySelector('p')?.textContent);

describe('Todos', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    todos = [
      todo({ id: 't1', title: 'Pagar la luz', notes: 'vence el 10', sort: 0 }),
      todo({ id: 't2', title: 'Cerrar el mes', sort: 1, createdAt: at(3, 8) }),
      todo({ id: 't3', title: 'Cargar el súper', done: true, doneAt: 1, sort: 2 }),
    ];
  });

  it('lista los pendientes en orden y cuenta los completados', async () => {
    await renderTodos();
    expect(titlesInOrder()).toEqual(['Pagar la luz', 'Cerrar el mes', 'Cargar el súper']);
    expect(screen.getByText('1 de 3 completadas')).toBeInTheDocument();
  });

  it('muestra la fecha de carga, con el detalle al lado si lo tiene', async () => {
    await renderTodos();
    expect(screen.getByText('24/07/26 · vence el 10')).toBeInTheDocument();
    // Sin notas queda sólo la fecha.
    expect(screen.getByText('03/08/26')).toBeInTheDocument();
  });

  it('tildar manda el PATCH con done', async () => {
    await renderTodos();
    fireEvent.click(screen.getByLabelText('Completar Cerrar el mes'));
    await waitFor(() => expect(patch).toHaveBeenCalledWith('/todos/t2', { done: true }));
  });

  it('destildar manda done:false', async () => {
    await renderTodos();
    fireEvent.click(screen.getByLabelText('Completar Cargar el súper'));
    await waitFor(() => expect(patch).toHaveBeenCalledWith('/todos/t3', { done: false }));
  });

  it('bajar un ítem manda el orden nuevo completo', async () => {
    await renderTodos();
    fireEvent.click(screen.getByLabelText('Bajar Pagar la luz'));
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith('/todos/reorder', { ids: ['t2', 't1', 't3'] }),
    );
  });

  it('subir un ítem manda el orden nuevo completo', async () => {
    await renderTodos();
    fireEvent.click(screen.getByLabelText('Subir Cargar el súper'));
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith('/todos/reorder', { ids: ['t1', 't3', 't2'] }),
    );
  });

  it('los extremos no se pueden mover', async () => {
    await renderTodos();
    expect(screen.getByLabelText('Subir Pagar la luz')).toBeDisabled();
    expect(screen.getByLabelText('Bajar Cargar el súper')).toBeDisabled();
  });

  it('reordenar reacomoda la lista antes de que responda el server (optimista)', async () => {
    await renderTodos();
    fireEvent.click(screen.getByLabelText('Bajar Pagar la luz'));
    await waitFor(() =>
      expect(titlesInOrder()).toEqual(['Cerrar el mes', 'Pagar la luz', 'Cargar el súper']),
    );
  });

  it('crear un pendiente postea el título', async () => {
    await renderTodos();
    fireEvent.click(screen.getByRole('button', { name: /Nuevo/ }));
    fireEvent.change(screen.getByLabelText('Tarea'), { target: { value: '  Llamar al gasista ' } });
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() =>
      expect(post).toHaveBeenCalledWith('/todos', { title: 'Llamar al gasista' }),
    );
  });

  it('editar precarga el ítem y borrar llama al DELETE', async () => {
    await renderTodos();
    fireEvent.click(screen.getByLabelText('Editar Pagar la luz'));
    expect(screen.getByLabelText('Tarea')).toHaveValue('Pagar la luz');
    expect(screen.getByLabelText('Detalle (opcional)')).toHaveValue('vence el 10');

    fireEvent.click(screen.getByRole('button', { name: 'Borrar' }));
    await waitFor(() => expect(del).toHaveBeenCalledWith('/todos/t1'));
  });

  it('sin pendientes muestra el estado vacío', async () => {
    todos = [];
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter>
          <Todos />
        </MemoryRouter>
      </QueryClientProvider>,
    );
    expect(await screen.findByText('Sin pendientes')).toBeInTheDocument();
  });
});
