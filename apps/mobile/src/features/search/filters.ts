import { formatPrice } from '@moment/shared';
import { MONTH_NAMES } from '@/components/v2';

// v2 Search and filters (App Design 2 2003:2918). The state is plain JSON so it
// travels in route params between Search, Results and Filters.

/** Where to search: near the device, or a city (optionally one area of it). */
export type SearchWhere = { kind: 'near' } | { kind: 'place'; city: string; area: string | null };

export interface SearchFilterState {
  /** Text typed on Search. */
  query: string | null;
  /** Category chips, by key (CATEGORY_CHIPS). */
  categories: string[];
  /** One category picked from a Search suggestion that is not a chip ("Skin Care"). */
  subcategory: { slug: string; label: string } | null;
  /** Where sheet; null is anywhere. */
  where: SearchWhere | null;
  /** When sheet: one day, "YYYY-MM-DD"; null is any day. */
  date: string | null;
  /** Language sheet: ISO codes; pros who speak any of them. */
  languages: string[];
  /** "Solo pros only" (and the Solo pros quick chip). */
  soloOnly: boolean;
  /** Distance slider in km; null is any distance (the "20 km+" end). Needs location. */
  maxDistanceKm: number | null;
  /** Price slider "Up to", minor units; null is any price (the "Rs 20,000+" end). */
  maxPrice: number | null;
  /** Rating chips: 3.5, 4 or 4.5; null is any. */
  minRating: number | null;
  /** "Open now" quick chip on Results. */
  openNow: boolean;
}

export const EMPTY_FILTERS: SearchFilterState = {
  query: null,
  categories: [],
  subcategory: null,
  where: null,
  date: null,
  languages: [],
  soloOnly: false,
  maxDistanceKm: null,
  maxPrice: null,
  minRating: null,
  openNow: false,
};

/**
 * Filters "Category" chips (2003:3330), in Figma's order. Each covers category
 * groups (and their children) by slug. Trips are the Tours and Adventure
 * groups, where tour companies and guides list their trips.
 */
export const CATEGORY_CHIPS: { key: string; label: string; slugs: string[] }[] = [
  { key: 'beauty', label: 'Beauty', slugs: ['beauty'] },
  { key: 'wellness', label: 'Health & Wellness', slugs: ['health-wellness'] },
  { key: 'tutoring', label: 'Tutoring', slugs: ['tutoring'] },
  { key: 'trips', label: 'Trips', slugs: ['tours', 'adventure'] },
  { key: 'food', label: 'Food', slugs: ['food'] },
  { key: 'art', label: 'Art & Culture', slugs: ['art-culture'] },
  { key: 'entertainment', label: 'Entertainment', slugs: ['entertainment'] },
];

export const categorySlugs = (f: Pick<SearchFilterState, 'categories' | 'subcategory'>) => [
  ...CATEGORY_CHIPS.filter((c) => f.categories.includes(c.key)).flatMap((c) => c.slugs),
  ...(f.subcategory ? [f.subcategory.slug] : []),
];

/** Language sheet options (2003:3952), as listing `languages` codes. */
export const LANGUAGES: { code: string; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'ur', label: 'Urdu' },
  { code: 'ar', label: 'Arabic' },
  { code: 'pa', label: 'Punjabi' },
  { code: 'ps', label: 'Pashto' },
];

/** Sliders (2003:3378 / 3390): the top end means "any". */
export const DISTANCE = { min: 1, max: 20, step: 1 } as const;
export const PRICE = { min: 50000, max: 2000000, step: 50000 } as const; // Rs 500 to Rs 20,000
export const RATINGS = [3.5, 4, 4.5] as const;

/** Results quick chips (2003:3044): shortcuts for filters. */
export const NEAR_ME_KM = 5;
export const UNDER_PRICE = 500000; // Rs 5,000
/** "Use my current location" without a distance: within the slider's top end. */
export const NEAR_RADIUS_KM = DISTANCE.max;
/** How far ahead the When sheet offers days. */
export const WHEN_DAYS_AHEAD = 90;

export const distanceLabel = (km: number | null) => (km === null ? 'Any distance' : `Within ${km} km`);
export const priceLabel = (max: number | null) => (max === null ? 'Any price' : `Up to ${formatPrice(max)}`);
export const ratingLabel = (r: number) => `${r.toFixed(1)}+`;

export function whereLabel(where: SearchWhere | null): string {
  if (!where) return 'Anywhere';
  if (where.kind === 'near') return 'Near you';
  return where.area ? `${where.area}, ${where.city}` : where.city;
}

const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/** "2026-01-24" -> "Sat, 24 Jan". */
export function dayLabel(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number) as [number, number, number];
  const date = new Date(y, m - 1, d);
  return `${SHORT_DAYS[date.getDay()]}, ${d} ${MONTH_NAMES[m - 1]?.slice(0, 3)}`;
}

export const whenLabel = (date: string | null) => (date ? dayLabel(date) : 'Any day');

export function languagesLabel(codes: string[]): string {
  const names = LANGUAGES.filter((l) => codes.includes(l.code)).map((l) => l.label);
  return names.length ? names.join(', ') : 'Any language';
}

/** How many filters are set: the "Filters · N" chip. Search text does not count. */
export function activeFilterCount(f: SearchFilterState): number {
  return [
    f.categories.length > 0 || f.subcategory !== null,
    f.where !== null,
    f.date !== null,
    f.languages.length > 0,
    f.soloOnly,
    f.maxDistanceKm !== null,
    f.maxPrice !== null,
    f.minRating !== null,
    f.openNow,
  ].filter(Boolean).length;
}

/** Same filters, nothing set; keeps the search text. */
export const clearFilters = (f: SearchFilterState): SearchFilterState => ({ ...EMPTY_FILTERS, query: f.query });

export const encodeFilters = (f: SearchFilterState) => JSON.stringify(f);

export function decodeFilters(raw: string | string[] | undefined): SearchFilterState {
  if (typeof raw !== 'string') return EMPTY_FILTERS;
  try {
    return { ...EMPTY_FILTERS, ...(JSON.parse(raw) as Partial<SearchFilterState>) };
  } catch {
    return EMPTY_FILTERS;
  }
}
