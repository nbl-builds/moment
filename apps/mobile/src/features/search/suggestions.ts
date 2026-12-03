import { searchFiltersSchema } from '@moment/shared';
import { api } from '@/lib/api';
import { CATEGORY_CHIPS } from './filters';
import type { SearchResult } from './search';

export type Suggestion =
  | { kind: 'category'; label: string; slugs: string[]; chipKey: string | null; count: number; city: string | null }
  | { kind: 'listing'; item: SearchResult };

/** Typed text needs this many letters before suggestions show. */
export const SUGGEST_MIN = 2;
const LISTINGS = 3;

/**
 * Live suggestions while typing (Search 2003:2972): the best matching
 * category with how many places it has in the user's city, then up to three
 * listings (shops' services, solo pros, trips) for the text. Real data.
 */
export async function searchSuggestions(text: string, city: string | null): Promise<Suggestion[]> {
  const q = text.trim().toLowerCase();
  if (q.length < SUGGEST_MIN) return [];

  const [categories, listings] = await Promise.all([
    api.catalog.listCategories(),
    api.catalog.searchListings(searchFiltersSchema.parse({ query: text.trim(), limit: LISTINGS })),
  ]);

  // Filters chips first (they cover whole groups), then single categories.
  const named = [
    ...CATEGORY_CHIPS.map((c) => ({ label: c.label, slugs: c.slugs, chipKey: c.key })),
    ...categories.map((c) => ({ label: c.name, slugs: [c.slug], chipKey: null as string | null })),
  ];
  const words = (label: string) => label.toLowerCase().split(/[\s&,]+/);
  const match =
    named.find((c) => words(c.label).some((w) => w.startsWith(q))) ?? named.find((c) => c.label.toLowerCase().includes(q));

  const out: Suggestion[] = [];
  if (match) {
    const { total } = await api.catalog.searchListings(
      searchFiltersSchema.parse({ categorySlugs: match.slugs, city: city ?? undefined, limit: 1 }),
    );
    if (total > 0) out.push({ kind: 'category', ...match, count: total, city });
  }
  for (const item of listings.items) out.push({ kind: 'listing', item });
  return out;
}
