import { SUBCITIES } from './constants';

// URL-safe subcity slugs for /areas/[subcity]. Subcity names are the source of
// truth; slugs are derived, and lookups are exact against the known set so an
// arbitrary slug can't reach the page.
export const subcitySlug = (subcity: string) =>
  subcity.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function subcityFromSlug(slug: string): string | null {
  return SUBCITIES.find((s) => subcitySlug(s) === slug) ?? null;
}

export const AREA_SLUGS = SUBCITIES.map(subcitySlug);
