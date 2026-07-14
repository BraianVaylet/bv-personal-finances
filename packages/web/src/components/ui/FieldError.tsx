interface FieldErrorProps {
  children?: string;
  id?: string;
}

/** Mensaje de error de un campo (oculto si no hay mensaje). */
export function FieldError({ children, id }: FieldErrorProps) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="medano-field__error mt-1">
      {children}
    </p>
  );
}
