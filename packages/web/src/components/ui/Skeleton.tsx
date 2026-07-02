import type { HTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

/** Bloque fantasma con pulso. El tamaño se da por className (h-*, w-*). */
export function Skeleton({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div aria-hidden className={cn('animate-pulse rounded-md bg-surface-2', className)} {...rest} />
  );
}

function keys(n: number, prefix: string): string[] {
  return Array.from({ length: n }, (_, i) => `${prefix}-${i}`);
}

/** Lista fantasma con la forma de las listas de movimientos (emoji + 2 líneas + monto). */
export function SkeletonList({ rows = 5 }: { rows?: number }) {
  return (
    <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
      {keys(rows, 'item').map((k) => (
        <div key={k} className="flex items-center gap-3 px-4 py-3">
          <Skeleton className="h-7 w-7 rounded-full" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
          <Skeleton className="h-4 w-16" />
        </div>
      ))}
    </div>
  );
}

/** Filas fantasma (label + monto) para tablas de reportes; va dentro de un Card p-0. */
export function SkeletonRows({ rows = 3 }: { rows?: number }) {
  return (
    <>
      {keys(rows, 'row').map((k) => (
        <div key={k} className="flex items-center justify-between gap-3 px-4 py-3">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-4 w-24" />
        </div>
      ))}
    </>
  );
}
