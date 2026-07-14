import { type InputHTMLAttributes, forwardRef } from 'react';
import { cn } from '../../lib/cn';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  invalid?: boolean;
}

/**
 * Input con las clases públicas de medano-ui. La asociación label/error la
 * hace el caller (patrón legacy con Label + FieldError); el estado inválido
 * lo estila medano vía [aria-invalid].
 */
export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { invalid, className, ...rest },
  ref,
) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn('medano-field__input w-full', className)}
      {...rest}
    />
  );
});
