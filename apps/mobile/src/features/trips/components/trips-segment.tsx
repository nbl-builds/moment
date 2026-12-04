import { v2Groups, v2Trips } from '@moment/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { EmptyState, FilterChips } from '@/components/v2';
import { Skeleton } from '@/features/home/components/skeleton';
import { useMyTrips, useGroupTrips, type TripFilter } from '../queries';
import { NextTripCard, TripCard } from './trip-card';

const T = v2Trips;
const G = v2Groups;

const CHIPS = [
  { value: 'all', label: 'All' },
  { value: 'month', label: 'This month' },
  { value: 'north', label: 'Northern areas' },
  { value: 'under30k', label: 'Under 30k' },
] as const;

/**
 * Groups > Group Trips (1977:4327): my next booked trip (opens its trip
 * group), then hosted trips with seats, filtered by the chips. Each card opens
 * Tour detail on that departure.
 */
export function TripsSegment({ city, now }: { city: string | null | undefined; now: number }) {
  const [filter, setFilter] = useState<TripFilter>('all');
  const trips = useGroupTrips(filter, city);
  const mine = useMyTrips();
  const next = mine.data?.[0];

  let list;
  if (trips.isPending) {
    list = [0, 1].map((i) => <Skeleton key={i} width="100%" height={T.cover * 0.6} radius={T.sectionRadius} tone="white" />);
  } else if (trips.isError) {
    list = <EmptyState title="Couldn’t load trips" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void trips.refetch() }} />;
  } else if (trips.data.length === 0) {
    list = (
      <EmptyState
        title={filter === 'all' ? 'No trips open right now' : 'No trips match'}
        body={filter === 'all' ? 'Tour companies and local guides add new departures often. Check back soon.' : 'Try another filter to see more trips.'}
        action={filter === 'all' ? undefined : { label: 'Show all trips', onPress: () => setFilter('all') }}
      />
    );
  } else {
    list = trips.data.map((t) => (
      <TripCard key={`${t.id}-${t.slot_id}`} trip={t} onPress={() => router.push({ pathname: '/trip/[id]', params: { id: t.id, slot: t.slot_id } })} />
    ));
  }

  return (
    <View style={styles.content}>
      {next ? (
        <NextTripCard trip={next} now={now} onPress={() => router.push({ pathname: '/trip-group/[id]', params: { id: next.group_id } })} />
      ) : null}
      <View style={styles.section}>
        <FilterChips chips={CHIPS} value={filter} onChange={setFilter} accessibilityLabel="Filter trips" />
        <View style={styles.list}>{list}</View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: G.sectionsGap },
  section: { gap: G.sectionGap },
  list: { gap: T.listGap },
});
