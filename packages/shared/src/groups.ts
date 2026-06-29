// Evaluación pura de grupos (tablas 🟢): ¿un gasto matchea los selectores?
// El BE arma un $or equivalente en la aggregation; esta versión sirve para
// previews en el FE y para testear la lógica sin DB. Ver docs/FUNCTIONAL.md §8.
import type { GroupSelector } from './types';

export interface MatchableExpense {
  categoryId: string;
  subcategoryId: string | null;
  tag: string | null;
}

export function matchesSelector(e: MatchableExpense, s: GroupSelector): boolean {
  if (s.type === 'category') return e.categoryId === s.refId;
  if (s.type === 'subcategory') return e.subcategoryId === s.refId;
  return e.tag !== null && e.tag === s.value;
}

/** Un gasto pertenece al grupo si matchea CUALQUIER selector. */
export function matchesGroup(e: MatchableExpense, selectors: GroupSelector[]): boolean {
  return selectors.some((s) => matchesSelector(e, s));
}
