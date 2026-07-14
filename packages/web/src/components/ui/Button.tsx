import { type ButtonProps, Button as MedanoButton } from '@medano-ui/react';

/**
 * Adapter sobre medano-ui: mantiene el default legacy type="button" (el
 * nativo es "submit" y varios callers dependen de no disparar el form).
 */
export function Button({ type = 'button', ...rest }: ButtonProps) {
  return <MedanoButton type={type} {...rest} />;
}
