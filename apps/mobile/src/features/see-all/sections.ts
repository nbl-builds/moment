import type { ProviderCardData, PickData, TripCardData } from '@/features/home/use-home-data';
import { api } from '@/lib/api';

// Home "See all" screens (App Design 2): Popular near you 1989:3576, Top pros
// 1989:3724, Group Trips 1989:3862, Just for you 1989:3974. Each chip reloads
// the list from Supabase with that filter.

const LIMIT = 50;
/** A city with fewer results than this falls back to every city, as on Home. */
const MIN_IN_CITY = 3;
/** "Under 30k" on Group Trips, in minor units (PKR paisa). */
const UNDER_30K = 30_000 * 100;

export interface SeeAllContext {
  city: string | undefined;
  near: { lat: number; lng: number } | null;
}

interface Section<K extends string, T> {
  kind: K;
  title: string;
  subtitle: string;
  chips: readonly { value: string; label: string }[];
  load: (chip: string, ctx: SeeAllContext, categorySlugs?: string[]) => Promise<T[]>;
  /** Empty list copy for the All chip. */
  empty: string;
}

async function inCityOrAll<T>(load: (city: string | undefined) => Promise<T[]>, city: string | undefined): Promise<T[]> {
  const inCity = await load(city);
  return city && inCity.length < MIN_IN_CITY ? load(undefined) : inCity;
}

const popular: Section<'providers', ProviderCardData> = {
  kind: 'providers',
  title: 'Popular near you',
  subtitle: 'Top rated shops and solo pros nearby',
  chips: [
    { value: 'all', label: 'All' },
    { value: 'shop', label: 'Shops' },
    { value: 'solo_pro', label: 'Solo pros' },
    { value: 'open', label: 'Open now' },
  ],
  load: (chip, { city, near }, categorySlugs) =>
    inCityOrAll(
      (c) =>
        api.catalog.discoverProviders({
          types: chip === 'shop' ? ['shop'] : chip === 'solo_pro' ? ['solo_pro'] : undefined,
          openNow: chip === 'open',
          categorySlugs,
          near: c ? near : null,
          city: c,
          limit: LIMIT,
        }),
      city,
    ),
  empty: 'Check back soon for shops and pros near you.',
};

const pros: Section<'pros', ProviderCardData> = {
  kind: 'pros',
  title: 'Top pros',
  subtitle: 'Independent pros, verified by Moment',
  chips: [
    { value: 'all', label: 'All' },
    { value: 'tutoring', label: 'Tutors' },
    { value: 'beauty', label: 'Beauty' },
    { value: 'fitness', label: 'Fitness' },
  ],
  load: (chip, { city }) =>
    inCityOrAll(
      (c) =>
        api.catalog.discoverProviders({
          types: ['solo_pro'],
          sort: 'rating',
          categorySlugs: chip === 'all' ? undefined : [chip],
          city: c,
          limit: LIMIT,
        }),
      city,
    ),
  empty: 'Check back soon for pros near you.',
};

const trips: Section<'trips', TripCardData> = {
  kind: 'trips',
  title: 'Group Trips',
  subtitle: 'Join a trip by a tour company or local guide',
  chips: [
    { value: 'all', label: 'All' },
    { value: 'month', label: 'This month' },
    { value: 'north', label: 'North' },
    { value: 'under30k', label: 'Under 30k' },
  ],
  // Every city's trips, the user's city first (trips leave from anywhere).
  load: (chip, { city }) =>
    api.catalog.groupTrips({
      city,
      thisMonth: chip === 'month',
      tag: chip === 'north' ? 'north' : undefined,
      maxPrice: chip === 'under30k' ? UNDER_30K : undefined,
      limit: LIMIT,
    }),
  empty: 'Check back soon for new trips.',
};

const forYou: Section<'picks', PickData> = {
  kind: 'picks',
  title: 'Just for you',
  subtitle: 'Picked from your interests and badge',
  chips: [
    { value: 'all', label: 'All' },
    { value: 'shop', label: 'Shops' },
    { value: 'solo_pro', label: 'Solo pros' },
    { value: 'trips', label: 'Trips' },
  ],
  load: (chip, { city }) =>
    api.catalog.justForYou({ city, kind: chip === 'all' ? undefined : (chip as 'shop' | 'solo_pro' | 'trips'), limit: LIMIT }),
  empty: 'Take the quiz and we’ll pick places for you.',
};

export const SEE_ALL_SECTIONS = { popular, pros, trips, 'for-you': forYou } as const;
export type SeeAllSection = (typeof SEE_ALL_SECTIONS)[keyof typeof SEE_ALL_SECTIONS];

export type SeeAllKey = keyof typeof SEE_ALL_SECTIONS;
export const isSeeAllKey = (key: string | undefined): key is SeeAllKey => key !== undefined && key in SEE_ALL_SECTIONS;
