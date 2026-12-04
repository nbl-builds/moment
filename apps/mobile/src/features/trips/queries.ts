import type { BookTripSeatsInput } from '@moment/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/features/auth/use-session';
import { api } from '@/lib/api';

// Group Trips data. Real backend (migration 046); only payments are mocked.

export type GroupTrip = Awaited<ReturnType<typeof api.catalog.groupTrips>>[number];
export type MyTrip = Awaited<ReturnType<typeof api.trips.mine>>[number];
export type TripGroup = Awaited<ReturnType<typeof api.trips.group>>;
export type TripUpdate = Awaited<ReturnType<typeof api.trips.updates>>[number];

/** Group Trips filters (Group Trips tab chips). */
export type TripFilter = 'all' | 'month' | 'north' | 'under30k';

/** "Under 30k": per person, minor units. */
const UNDER_30K = 3_000_000;

export const tripKeys = {
  all: ['trips'] as const,
  list: (filter: TripFilter, city: string | null | undefined) => ['trips', 'list', filter, city ?? null] as const,
  departures: (listingId: string) => ['trips', 'departures', listingId] as const,
  mine: (userId: string | undefined) => ['trips', 'mine', userId] as const,
  group: (groupId: string) => ['trips', 'group', groupId] as const,
  updates: (groupId: string) => ['trips', 'updates', groupId] as const,
  packed: (groupId: string) => ['trips', 'packed', groupId] as const,
};

/** Trips with their next departure that has seats; the user's city first. */
export function useGroupTrips(filter: TripFilter, city: string | null | undefined, enabled = true) {
  return useQuery({
    queryKey: tripKeys.list(filter, city),
    queryFn: () =>
      api.catalog.groupTrips({
        city: city ?? undefined,
        thisMonth: filter === 'month',
        tag: filter === 'north' ? 'north' : undefined,
        maxPrice: filter === 'under30k' ? UNDER_30K : undefined,
        limit: 30,
      }),
    enabled,
    placeholderData: (prev) => prev,
  });
}

/** Tour detail: upcoming departures, travellers and the host's trips run. Guests too. */
export function useTripDepartures(listingId: string | undefined) {
  return useQuery({ queryKey: tripKeys.departures(listingId ?? ''), queryFn: () => api.trips.departures(listingId as string), enabled: Boolean(listingId) });
}

/** My hosted trip groups whose trip has not ended, soonest first. */
export function useMyTrips() {
  const userId = useSession()?.user.id;
  return useQuery({ queryKey: tripKeys.mine(userId), queryFn: () => api.trips.mine(), enabled: Boolean(userId) });
}

export function useTripGroup(groupId: string | undefined) {
  const userId = useSession()?.user.id;
  return useQuery({ queryKey: [...tripKeys.group(groupId ?? ''), userId], queryFn: () => api.trips.group(groupId as string), enabled: Boolean(groupId && userId) });
}

export function useTripUpdates(groupId: string | undefined) {
  return useQuery({ queryKey: tripKeys.updates(groupId ?? ''), queryFn: () => api.trips.updates(groupId as string), enabled: Boolean(groupId) });
}

/** "What to bring": what I have packed. */
export function usePacked(groupId: string | undefined) {
  return useQuery({ queryKey: tripKeys.packed(groupId ?? ''), queryFn: () => api.trips.packed(groupId as string), enabled: Boolean(groupId) });
}

/** Tick or untick an item, shown at once. */
export function useSetPacked(groupId: string) {
  const queryClient = useQueryClient();
  const key = tripKeys.packed(groupId);
  return useMutation({
    mutationFn: ({ item, packed }: { item: string; packed: boolean }) => api.trips.setPacked(groupId, item, packed),
    onMutate: async ({ item, packed }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData<string[]>(key);
      queryClient.setQueryData<string[]>(key, (old = []) => (packed ? [...old.filter((x) => x !== item), item] : old.filter((x) => x !== item)));
      return { before };
    },
    onError: (_e, _v, ctx) => queryClient.setQueryData(key, ctx?.before),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

/** Book seats; refreshes trips, groups, plans and bookings after. */
export function useBookTripSeats() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: BookTripSeatsInput) => api.trips.book(input),
    onSettled: () =>
      Promise.all(
        [tripKeys.all, ['groups'], ['plans'], ['bookings']].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      ),
  });
}
