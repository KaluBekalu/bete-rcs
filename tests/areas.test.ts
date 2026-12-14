import { describe, expect, it } from 'vitest';
import { subcitySlug, subcityFromSlug, AREA_SLUGS } from '@/lib/areas';
import { SUBCITIES } from '@/lib/constants';

describe('subcitySlug', () => {
  it('lowercases and hyphenates', () => {
    expect(subcitySlug('Bole')).toBe('bole');
    expect(subcitySlug('Nifas Silk-Lafto')).toBe('nifas-silk-lafto');
    expect(subcitySlug('Addis Ketema')).toBe('addis-ketema');
  });
});

describe('subcityFromSlug', () => {
  it('round-trips every known subcity', () => {
    for (const s of SUBCITIES) {
      expect(subcityFromSlug(subcitySlug(s))).toBe(s);
    }
  });
  it('rejects unknown slugs', () => {
    expect(subcityFromSlug('atlantis')).toBeNull();
    expect(subcityFromSlug('')).toBeNull();
  });
});

describe('AREA_SLUGS', () => {
  it('has one slug per subcity', () => {
    expect(AREA_SLUGS).toHaveLength(SUBCITIES.length);
  });
});
