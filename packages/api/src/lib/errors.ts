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
export const validation = (m = 'Datos inválidos.', details?: ErrorDetail[]) =>
  new AppError(422, 'VALIDATION', m, details);
