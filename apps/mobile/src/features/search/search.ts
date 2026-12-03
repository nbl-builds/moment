import { searchFiltersSchema } from '@moment/shared';
import { api } from '@/lib/api';
import { categorySlugs, NEAR_RADIUS_KM, type SearchFilterState } from './filters';
import { availableListingIds } from './mock';

export type SearchResult = Awaited<ReturnType<typeof api.catalog.searchListings>>['items'][number];
type Coords = { lat: number; lng: number } | null;

export interface SearchPage {
  items: SearchResult[];
  total: number;
  /** Next offset, or null when there are no more. */
  nextOffset: number | null;
  /** km from the device, by listing id (when location is on). */
  distances: Map<string, number>;
}

const PAGE = 20;
/** `discover_providers` returns at most 100 providers. */
const PROVIDER_LIMIT = 100;

/** The radius the filters ask for: the Distance slider, else 20 km for "Use my current location". */
export function searchRadiusKm(f: SearchFilterState, coords: Coords): number | null {
  if (!coords) return null;
  return f.maxDistanceKm ?? (f.where?.kind === 'near' ? NEAR_RADIUS_KM : null);
}

/**
 * "Open now" and distance are provider-level: the providers that match, from
 * `discover_providers` (business hours, nearest first). Null when neither is set.
 */
export async function matchingProviderIds(f: SearchFilterState, coords: Coords): Promise<string[] | null> {
  const radius = searchRadiusKm(f, coords);
  if (!f.openNow && radius === null) return null;
  const providers = await api.catalog.discoverProviders({
    types: ['shop', 'solo_pro', 'tour_company'],
    near: radius !== null ? coords : null,
    openNow: f.openNow,
    limit: PROVIDER_LIMIT,
  });
  return providers.filter((p) => radius === null || (p.distance_km !== null && Number(p.distance_km) <= radius)).map((p) => p.id);
}

function toApiFilters(f: SearchFilterState, providerIds: string[] | null, page: { limit: number; offset: number }) {
  const place = f.where?.kind === 'place' ? f.where : null;
  const slugs = categorySlugs(f);
  return searchFiltersSchema.parse({
    query: f.query ?? undefined,
    categorySlugs: slugs.length ? slugs : undefined,
    providerTypes: f.soloOnly ? ['solo_pro'] : undefined,
    businessIds: providerIds ?? undefined,
    city: place?.city,
    area: place?.area ?? undefined,
    languages: f.languages.length ? f.languages : undefined,
    priceMax: f.maxPrice ?? undefined,
    minRating: f.minRating ?? undefined,
    sort: f.minRating !== null ? 'rating' : 'recommended',
    ...page,
  });
}

/**
 * One page of results (shops' and solo pros' services, and group trips).
 * Text, categories, provider type, where, language, price and rating go to
 * `api.catalog.searchListings`; open now and distance narrow it to matching
 * providers first; the day uses a mock until availability search exists.
 */
export async function searchPage(f: SearchFilterState, providerIds: string[] | null, coords: Coords, offset: number): Promise<SearchPage> {
  if (providerIds?.length === 0) return { items: [], total: 0, nextOffset: null, distances: new Map() };
  const { items, total } = await api.catalog.searchListings(toApiFilters(f, providerIds, { limit: PAGE, offset }));

  let kept = items;
  if (f.date) {
    const available = await availableListingIds(kept.map((l) => l.id), f.date);
    kept = kept.filter((l) => available.has(l.id));
  }
  const distances = coords ? await api.catalog.listingDistances(coords, kept.map((l) => l.id)) : new Map<string, number>();
  const next = offset + items.length;
  return { items: kept, total, nextOffset: next < total ? next : null, distances };
}

/** "Show N results" on Filters: the count only. */
export async function searchCount(f: SearchFilterState, coords: Coords): Promise<number> {
  const providerIds = await matchingProviderIds(f, coords);
  if (providerIds?.length === 0) return 0;
  const { total } = await api.catalog.searchListings(toApiFilters(f, providerIds, { limit: 1, offset: 0 }));
  return total;
}
