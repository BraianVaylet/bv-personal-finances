/**
 * Copia solo las claves con valor definido de un patch parcial: los `undefined`
 * no deben pisar campos en Mongo (`null` sí — significa "limpiar el campo").
 * Compartido por todos los repositorios para updates PATCH.
 */
export function cleanPatch<T extends object>(patch: T): Partial<T> {
  const out: Partial<T> = {};
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined) (out as Record<string, unknown>)[key] = value;
  }
  return out;
}
