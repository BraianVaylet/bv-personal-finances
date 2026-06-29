import type { ReactNode } from 'react';
import { Card } from './ui';

interface StatTileProps {
  label: string;
  children: ReactNode; // valor (ej. <MoneyText/>)
  sub?: ReactNode;
}

export function StatTile({ label, children, sub }: StatTileProps) {
  return (
    <Card className="p-4">
      <p className="text-dim text-xs">{label}</p>
      <p className="mt-1 font-semibold text-fg text-lg">{children}</p>
      {sub && <p className="mt-0.5 text-muted text-xs">{sub}</p>}
    </Card>
  );
}
