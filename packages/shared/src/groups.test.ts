import { describe, expect, it } from 'vitest';
import { type MatchableExpense, matchesGroup } from './groups';
import type { GroupSelector } from './types';

const expense = (over: Partial<MatchableExpense>): MatchableExpense => ({
  categoryId: 'c1',
  subcategoryId: null,
  tag: null,
  ...over,
});

describe('matchesGroup', () => {
  const selectors: GroupSelector[] = [
    { type: 'category', refId: 'auto', value: null },
    { type: 'subcategory', refId: 'seguro', value: null },
    { type: 'tag', refId: null, value: 'bariloche' },
  ];

  it('matchea por categoría, subcategoría o tag', () => {
    expect(matchesGroup(expense({ categoryId: 'auto' }), selectors)).toBe(true);
    expect(matchesGroup(expense({ subcategoryId: 'seguro' }), selectors)).toBe(true);
    expect(matchesGroup(expense({ tag: 'bariloche' }), selectors)).toBe(true);
  });

  it('no matchea cuando nada coincide', () => {
    expect(matchesGroup(expense({ categoryId: 'otra', tag: 'x' }), selectors)).toBe(false);
  });
});
