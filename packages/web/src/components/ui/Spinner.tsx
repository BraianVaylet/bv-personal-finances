import {
  Spinner as MedanoSpinner,
  type SpinnerProps as MedanoSpinnerProps,
} from '@medano-ui/react';

interface SpinnerProps {
  size?: number;
  label?: string;
}

const SM_MAX_PX = 16;
const MD_MAX_PX = 22;
const DEFAULT_SIZE = 20;

function sizeToken(px: number): NonNullable<MedanoSpinnerProps['size']> {
  if (px <= SM_MAX_PX) return 'sm';
  if (px <= MD_MAX_PX) return 'md';
  return 'lg';
}

/** Adapter sobre medano-ui: la firma legacy usa tamaño en px. */
export function Spinner({ size = DEFAULT_SIZE, label = 'Cargando' }: SpinnerProps) {
  return <MedanoSpinner size={sizeToken(size)} label={label} />;
}
