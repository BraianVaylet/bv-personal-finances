import type { Summary } from '@bv/shared';
import { cn } from '../lib/cn';
import { MoneyText } from './MoneyText';
import { Card, Skeleton } from './ui';

function Amount({ ars, usd }: { ars: number; usd: number }) {
  return (
    <div className="flex justify-end gap-4 text-sm tabular-nums">
      <MoneyText amount={ars} currency="ARS" className="text-fg" />
      <MoneyText amount={usd} currency="USD" className="text-muted" />
    </div>
  );
}

/** Tabla Resumen: Ingresos / Gastos / Resto (auto), columnas ARS y USD.
 * La tarjeta de crédito se muestra aparte (se paga el mes siguiente). */
export function SummaryCard({ summary }: { summary: Summary }) {
  const restoArsPos = summary.restoAuto.ars >= 0;
  const restoUsdPos = summary.restoAuto.usd >= 0;
  return (
    <Card className="space-y-3">
      <Row label="Ingresos">
        <Amount ars={summary.ingresos.ars} usd={summary.ingresos.usd} />
      </Row>
      <Row label="Gastos">
        <Amount ars={summary.gastos.ars} usd={summary.gastos.usd} />
      </Row>
      <div className="border-border border-t pt-3">
        <Row label="Resto (auto)">
          <div className="flex justify-end gap-4 text-sm tabular-nums">
            <MoneyText
              amount={summary.restoAuto.ars}
              currency="ARS"
              className={cn('font-semibold', restoArsPos ? 'text-ok' : 'text-danger')}
            />
            <MoneyText
              amount={summary.restoAuto.usd}
              currency="USD"
              className={cn('font-semibold', restoUsdPos ? 'text-ok' : 'text-danger')}
            />
          </div>
        </Row>
      </div>
      <div className="border-border border-t pt-3">
        <Row label="Tarjeta (a pagar próx. mes)">
          <Amount ars={summary.tarjeta.ars} usd={summary.tarjeta.usd} />
        </Row>
      </div>
    </Card>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-muted text-sm">{label}</span>
      {children}
    </div>
  );
}

function RowSkeleton() {
  return (
    <div className="flex items-center justify-between gap-4 py-0.5">
      <Skeleton className="h-4 w-20" />
      <div className="flex justify-end gap-4">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-4 w-16" />
      </div>
    </div>
  );
}

/** Placeholder con la misma estructura que SummaryCard: evita saltos de layout. */
export function SummaryCardSkeleton() {
  return (
    <Card className="space-y-3">
      <RowSkeleton />
      <RowSkeleton />
      <div className="border-border border-t pt-3">
        <RowSkeleton />
      </div>
      <div className="border-border border-t pt-3">
        <RowSkeleton />
      </div>
    </Card>
  );
}
