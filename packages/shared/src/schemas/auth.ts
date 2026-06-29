import { z } from 'zod';

/** Restricciones de alias/contraseña compartidas por FE y BE. */
export const LIMITS = {
  alias: { min: 3, max: 20, pattern: /^[a-zA-Z0-9_]+$/ },
  password: { min: 8, max: 100 },
} as const;

export const aliasSchema = z
  .string()
  .trim()
  .min(LIMITS.alias.min, `Mínimo ${LIMITS.alias.min} caracteres.`)
  .max(LIMITS.alias.max, `Máximo ${LIMITS.alias.max} caracteres.`)
  .regex(LIMITS.alias.pattern, 'Solo letras, números y guion bajo.')
  .transform((s) => s.toLowerCase());

const passwordSchema = z
  .string()
  .min(LIMITS.password.min, `Mínimo ${LIMITS.password.min} caracteres.`)
  .max(LIMITS.password.max, `Máximo ${LIMITS.password.max} caracteres.`);

export const registerSchema = z
  .object({
    alias: aliasSchema,
    password: passwordSchema,
    // Token de registro: lo exige el BE salvo en dev sin tokens configurados.
    registerToken: z.string().trim().min(1).optional(),
    // Recuperación opcional (pregunta/respuesta, sin email).
    recoveryQuestion: z.string().trim().min(3).max(120).optional(),
    recoveryAnswer: z.string().trim().min(1).max(120).optional(),
  })
  .strict()
  .refine((d) => (d.recoveryQuestion ? !!d.recoveryAnswer : true), {
    path: ['recoveryAnswer'],
    message: 'Ingresá la respuesta de recuperación.',
  });

export const loginSchema = z
  .object({
    alias: aliasSchema,
    password: z.string().min(1, 'Ingresá tu contraseña.'),
  })
  .strict();

export const recoverySchema = z
  .object({
    alias: aliasSchema,
    answer: z.string().trim().min(1, 'Ingresá la respuesta.'),
    newPassword: passwordSchema,
  })
  .strict();

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RecoveryInput = z.infer<typeof recoverySchema>;

/** Normaliza la respuesta de recuperación para comparar (case/espacios). */
export function normalizeAnswer(answer: string): string {
  return answer.trim().toLowerCase().replace(/\s+/g, ' ');
}
