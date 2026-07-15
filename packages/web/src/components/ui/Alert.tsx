import { type AlertTone, Alert as MedanoAlert } from '@medano-ui/react';
import type { ReactNode } from 'react';

type Tone = 'info' | 'warning' | 'danger';

const TONE_MAP: Record<Tone, AlertTone> = {
  info: 'info',
  warning: 'caution',
  danger: 'danger',
};

/**
 * Adapter sobre medano-ui: la firma legacy usa children como título y llama
 * `warning` al tono caution. Solo danger interrumpe a lectores de pantalla
 * (role=alert lo decide medano).
 */
export function Alert({ tone = 'info', children }: { tone?: Tone; children: ReactNode }) {
  return <MedanoAlert tone={TONE_MAP[tone]} title={children} />;
}
