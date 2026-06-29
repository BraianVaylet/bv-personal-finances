import type { ErrorCode, ErrorDetail } from '@bv/shared';

/** Error de dominio con status HTTP + código tipado. El middleware lo serializa. */
export class AppError extends Error {
  constructor(
    public status: number,
    public code: ErrorCode,
    message: string,
    public details?: ErrorDetail[],
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const unauthenticated = (m = 'No autenticado.') => new AppError(401, 'UNAUTHENTICATED', m);
export const forbidden = (m = 'Prohibido.') => new AppError(403, 'FORBIDDEN', m);
export const notFound = (m = 'No encontrado.') => new AppError(404, 'NOT_FOUND', m);
export const conflict = (m = 'Conflicto.') => new AppError(409, 'CONFLICT', m);
export const validationError = (m = 'Datos inválidos.', details?: ErrorDetail[]) =>
  new AppError(422, 'VALIDATION', m, details);
export const csrfInvalid = (m = 'Token CSRF inválido.') => new AppError(403, 'FORBIDDEN', m);
export const rateLimited = (m = 'Demasiados intentos. Probá más tarde.') =>
  new AppError(429, 'RATE_LIMITED', m);
export const invalidToken = (m = 'Token de registro inválido.') =>
  new AppError(401, 'INVALID_TOKEN', m);
