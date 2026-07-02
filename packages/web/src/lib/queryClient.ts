import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './apiClient';

/** QueryClient compartido. No reintenta errores 4xx (cliente); sí fallos de red. */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 60_000,
        // Mantiene en cache los meses ya visitados: volver a ellos es instantáneo.
        gcTime: 15 * 60_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          if (error instanceof ApiError && error.status >= 400 && error.status < 500) return false;
          return failureCount < 2;
        },
      },
      mutations: { retry: false },
    },
  });
}
