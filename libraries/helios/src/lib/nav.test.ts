// Port of the `#[cfg(test)]` cases of `src/nav.rs`.
import { describe, expect, it } from 'vitest';
import { pageDigit, pageFromDigit, pageFromGotoKey, pageFromPath, pageGotoKey, PAGES } from './nav';

describe('nav', () => {
  it('keys are unique', () => {
    for (const page of PAGES) {
      expect(pageFromGotoKey(pageGotoKey(page))).toBe(page);
      const digit = pageDigit(page);
      if (digit) expect(pageFromDigit(digit)).toBe(page);
    }
  });
  it('path matches with extra segments', () => {
    expect(pageFromPath('/results/abc')).toBe('results');
    expect(pageFromPath('/results')).toBe('results');
    expect(pageFromPath('/resultsx')).toBeUndefined();
  });
});
