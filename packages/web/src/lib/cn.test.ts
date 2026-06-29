import { describe, expect, it } from 'vitest';
import { cn } from './cn';

describe('cn', () => {
  it('une clases truthy y descarta falsy', () => {
    expect(cn('a', false, 'b', null, undefined, 'c')).toBe('a b c');
    expect(cn()).toBe('');
  });
});
