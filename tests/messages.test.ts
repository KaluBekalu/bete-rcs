import { describe, expect, it } from 'vitest';
import am from '../messages/am.json';
import en from '../messages/en.json';

// Amharic is the default locale; a key present in one file but not the other
// silently renders the raw key (or English) to users. This test makes message
// drift a CI failure instead of a production embarrassment.

function keyPaths(obj: unknown, prefix = ''): string[] {
  if (typeof obj !== 'object' || obj === null) return [prefix];
  return Object.entries(obj).flatMap(([k, v]) =>
    keyPaths(v, prefix ? `${prefix}.${k}` : k)
  );
}

describe('message catalogs', () => {
  const amKeys = new Set(keyPaths(am));
  const enKeys = new Set(keyPaths(en));

  it('am and en define exactly the same keys', () => {
    const missingInEn = [...amKeys].filter((k) => !enKeys.has(k));
    const missingInAm = [...enKeys].filter((k) => !amKeys.has(k));
    expect(missingInEn, 'keys missing from en.json').toEqual([]);
    expect(missingInAm, 'keys missing from am.json').toEqual([]);
  });

  it('no message is an empty string', () => {
    const empties = (obj: unknown, prefix = ''): string[] => {
      if (typeof obj === 'string') return obj.trim() === '' ? [prefix] : [];
      if (typeof obj !== 'object' || obj === null) return [];
      return Object.entries(obj).flatMap(([k, v]) =>
        empties(v, prefix ? `${prefix}.${k}` : k)
      );
    };
    expect(empties(am)).toEqual([]);
    expect(empties(en)).toEqual([]);
  });
});
