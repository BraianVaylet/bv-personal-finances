import { Spinner } from './Spinner';

/** Loader de página completa, centrado. Fallback de Suspense y chequeo de sesión. */
export function PageLoader() {
  return (
    <div className="flex min-h-dvh items-center justify-center">
      <Spinner size={28} />
    </div>
  );
}
