import { v2Colors, v2Home, v2Radii, v2Space } from '@moment/shared';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, EmptyState, PhotoCard } from '@/components/v2';
import { openBusiness } from '@/features/business/navigation';
import { durationText, firstMedia, tripPrice, tripTitle } from '@/features/discovery/labels';
import { Skeleton } from '@/features/home/components/skeleton';
import { api } from '@/lib/api';

/**
 * Group Trip placeholder: the trip's photo, title and company, and a way to
 * the company page. The real trip detail and seat booking come in Phase 9
 * (docs/MOMENT_MOBILE_PLAN.md), which replaces this screen.
 */
export default function TripPlaceholderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const trip = useQuery({
    queryKey: ['trip', id],
    queryFn: async () => (await api.catalog.listingsByIds([id]))[0] ?? null,
    enabled: Boolean(id),
  });
  const t = trip.data;
  const photo = t ? api.media.url(firstMedia(t.media)) : null;

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + v2Space.headerTop, paddingBottom: insets.bottom + v2Space.screenBottom }]}>
        <BackButton />
        {trip.isPending ? (
          <Skeleton width="100%" height={v2Home.tripHeight} radius={v2Radii.photo} tone="white" />
        ) : trip.isError || !t ? (
          <EmptyState
            title="Couldn’t load this trip"
            body={trip.isError ? 'Check your connection and try again.' : 'This trip is no longer listed.'}
            action={trip.isError ? { label: 'Try again', onPress: () => void trip.refetch() } : undefined}
          />
        ) : (
          <>
            <PhotoCard
              image={{ uri: photo ?? undefined }}
              title={tripTitle(t.title, t.duration_minutes)}
              subtitle={[t.business.name, durationText(t.duration_minutes)].filter(Boolean).join(' · ')}
              price={tripPrice(t.price_amount, t.currency, t.price_unit) ?? undefined}
              width="100%"
              height={v2Home.tripHeight}
            />
            <EmptyState
              title="Trip details coming soon"
              body="Soon you’ll see the full plan and book seats here. For now, see what else this company offers."
              action={{ label: `See ${t.business.name}`, onPress: () => openBusiness(t.business.slug) }}
            />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  content: { paddingHorizontal: v2Space.screenX, gap: v2Home.sectionGap },
});
