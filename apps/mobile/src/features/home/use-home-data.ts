import { useQueries, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { useSession } from '@/features/auth/use-session';
import { useActiveBookings } from '@/features/bookings/queries';
import { api } from '@/lib/api';
import { useUserPlace } from './use-user-place';

export type ProviderCardData = Awaited<ReturnType<typeof api.catalog.discoverProviders>>[number];
export type TripCardData = Awaited<ReturnType<typeof api.catalog.groupTrips>>[number];
export type PickData = Awaited<ReturnType<typeof api.catalog.justForYou>>[number];
/** Old listing and host cards, still used by Search results, bucket lists and groups until their v2 phases. */
export type ListingCardData = Awaited<ReturnType<typeof api.catalog.popularActivities>>[number];
export type HostCardData = Awaited<ReturnType<typeof api.catalog.topHosts>>[number];

/** Cards per Home rail; Just for you shows three rows (1988:4024). */
const RAIL = 10;
const PICKS = 3;
/** A city with fewer providers than this falls back to every city, so rails stay full. */
const MIN_IN_CITY = 3;

/**
 * Everything the v2 Home shows (1988:3862), from Supabase through `api.*`:
 * - Coming up: the signed-in user's next booking (shared with the Bookings tab)
 * - Popular near you: shops and solo pros, nearest first with location, else the user's city
 * - Top pros: solo pros by rating, in the user's city
 * - Group Trips: tour companies' trips with seats left, the user's city first
 * - Just for you: listings ranked by the quiz badge, falling back to popular
 */
export function useHomeData() {
  const queryClient = useQueryClient();
  const userId = useSession()?.user.id;
  const { place, ready } = useUserPlace();
  const city = place.city ?? undefined;
  const near = place.coords;
  const [refreshing, setRefreshing] = useState(false);

  const upcoming = useActiveBookings();

  const [popular, pros, trips, picks] = useQueries({
    queries: [
      {
        queryKey: ['home', 'popular', near?.lat, near?.lng, city],
        queryFn: async () => {
          const nearby = await api.catalog.discoverProviders({ near, city, limit: RAIL });
          return !near && city && nearby.length < MIN_IN_CITY ? api.catalog.discoverProviders({ limit: RAIL }) : nearby;
        },
        enabled: ready,
      },
      {
        queryKey: ['home', 'pros', city],
        queryFn: async () => {
          const inCity = await api.catalog.discoverProviders({ types: ['solo_pro'], sort: 'rating', city, limit: RAIL });
          return city && inCity.length < MIN_IN_CITY ? api.catalog.discoverProviders({ types: ['solo_pro'], sort: 'rating', limit: RAIL }) : inCity;
        },
        enabled: ready,
      },
      {
        queryKey: ['home', 'trips', city],
        queryFn: () => api.catalog.groupTrips({ city, limit: RAIL }),
        enabled: ready,
      },
      {
        // The user id is in the key: the ranking reads the signed-in user's badge.
        queryKey: ['home', 'for-you', city, userId],
        queryFn: () => api.catalog.justForYou({ city, limit: PICKS }),
        enabled: ready,
      },
    ],
  });

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['home'] }),
        queryClient.invalidateQueries({ queryKey: ['bookings', 'list'] }),
        queryClient.invalidateQueries({ queryKey: ['device-location'] }),
      ]);
    } finally {
      setRefreshing(false);
    }
  }, [queryClient]);

  return {
    city,
    nextBooking: upcoming.data?.[0] ?? null,
    popular,
    pros,
    trips,
    picks,
    refresh,
    refreshing,
  };
}
