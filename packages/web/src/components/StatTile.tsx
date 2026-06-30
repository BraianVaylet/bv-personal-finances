import type { ReactNode } from 'react';
import { Card } from './ui';

interface StatTileProps {
  label: string;
  children: ReactNode; // valor (ej. <MoneyText/>)
  sub?: ReactNode;
}

export function StatTile({ label, children, sub }: StatTileProps) {
  return (
    <Card className="flex items-center justify-between gap-3 p-4">
      <p className="text-muted text-sm">{label}</p>
      <div className="text-right">
        <p className="font-semibold text-fg text-lg tabular-nums">{children}</p>
        {sub && <p className="text-dim text-xs tabular-nums">{sub}</p>}
      </div>
    </Card>
  );
}
