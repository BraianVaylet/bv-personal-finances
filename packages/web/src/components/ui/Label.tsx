import type { LabelHTMLAttributes } from 'react';
import { cn } from '../../lib/cn';

export function Label({ className, children, ...rest }: LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    // biome-ignore lint/a11y/noLabelWithoutControl: la asociación (htmlFor) la provee quien lo usa vía ...rest
    <label className={cn('medano-field__label mb-1 block', className)} {...rest}>
      {children}
    </label>
  );
}
