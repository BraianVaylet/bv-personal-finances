// Tipos comunes de API. Los DTOs de dominio se agregan por fase.

/** Códigos de error de la API. Forma del cuerpo: { error: { code, message, details? } }. */
export type ErrorCode =
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'CONFLICT'
  | 'INVALID_TOKEN'
  | 'RATE_LIMITED'
  | 'INTERNAL'
  | 'NETWORK';

export interface ErrorDetail {
  path: string;
  message: string;
}

/** Cuerpo de error estándar de la API. */
export interface ApiError {
  error: {
    code: ErrorCode;
    message: string;
    details?: ErrorDetail[];
  };
}

/** Usuario expuesto al cliente (sin hashes ni datos sensibles). */
export interface PublicUser {
  id: string;
  alias: string;
}
