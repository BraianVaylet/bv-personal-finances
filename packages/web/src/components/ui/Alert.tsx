import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

type Tone = 'info' | 'warning' | 'danger';

const TONES: Record<Tone, string> = {
  info: 'border-primary/30 bg-primary-soft text-primary',
  warning: 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
  danger: 'border-danger/30 bg-danger/10 text-danger',
};

export function Alert({ tone = 'info', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <div role="alert" className={cn('rounded-lg border px-3 py-2 text-sm', TONES[tone])}>
      {children}
    </div>
  );
}
