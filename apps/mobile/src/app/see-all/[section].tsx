import { v2Colors, v2Home, v2Radii, v2Space } from '@moment/shared';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactElement } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, EmptyState, FilterChips, PageTitle, PhotoCard } from '@/components/v2';
import { openBusiness } from '@/features/business/navigation';
import { DiscoveryRow } from '@/features/discovery/discovery-row';
import { priceText, providerPill, providerSubtitle, ratingText, seatsText, tripPrice, tripRunnerLabel, tripTitle } from '@/features/discovery/labels';
import { openPick, pickRow } from '@/features/discovery/picks';
import { homeCategory } from '@/features/home/categories';
import { Skeleton } from '@/features/home/components/skeleton';
import type { PickData, ProviderCardData, TripCardData } from '@/features/home/use-home-data';
import { useUserPlace } from '@/features/home/use-user-place';
import { isSeeAllKey, SEE_ALL_SECTIONS, type SeeAllKey } from '@/features/see-all/sections';
import { api } from '@/lib/api';

type Item = ProviderCardData | TripCardData | PickData;

/**
 * A Home section's full list (App Design 2: 1989:3576 / 3724 / 3862 / 3974):
 * back button, title and subtitle, filter chips, then rows or trip cards.
 * Popular near you opened from a Home category (`?category=beauty`) shows that
 * category under its own title.
 */
export default function SeeAllScreen() {
  const { section, category } = useLocalSearchParams<{ section?: string; category?: string }>();
  const key: SeeAllKey = isSeeAllKey(section) ? section : 'popular';
  const config = SEE_ALL_SECTIONS[key];
  const cat = key === 'popular' ? homeCategory(category) : undefined;
  const insets = useSafeAreaInsets();
  const { place, ready } = useUserPlace();
  const [chip, setChip] = useState('all');
  const city = place.city ?? undefined;
  const near = place.coords;

  const list = useQuery({
    queryKey: ['see-all', key, chip, cat?.key, city, near?.lat, near?.lng],
    queryFn: (): Promise<Item[]> => config.load(chip, { city, near }, cat?.slugs),
    enabled: ready,
  });
  const items = list.data ?? [];
  const trips = config.kind === 'trips';
  const chipLabel = config.chips.find((c) => c.value === chip)?.label;

  const header = (
    <View style={styles.header}>
      <View style={styles.inset}>
        <BackButton />
        <PageTitle title={cat?.label ?? config.title} subtitle={cat?.subtitle ?? config.subtitle} />
      </View>
      <FilterChips chips={config.chips} value={chip} onChange={setChip} accessibilityLabel={`Filter ${config.title}`} />
    </View>
  );

  const empty = list.isPending ? (
    <View style={[styles.inset, styles.gap(trips)]}>
      {[0, 1, 2, 3].map((i) =>
        trips ? (
          <Skeleton key={i} width="100%" height={v2Home.tripListHeight} radius={v2Radii.photo} tone="white" />
        ) : (
          <Skeleton key={i} width="100%" height={v2Home.rowPhoto + v2Home.rowPadding * 2} radius={v2Home.rowRadius} tone="white" />
        ),
      )}
    </View>
  ) : list.isError ? (
    <EmptyState
      title={`Couldn’t load ${config.title.toLowerCase()}`}
      body="Check your connection and try again."
      action={{ label: 'Try again', onPress: () => void list.refetch() }}
      style={styles.inset}
    />
  ) : (
    <EmptyState
      title={chip === 'all' ? 'Nothing here yet' : `Nothing for ${chipLabel} yet`}
      body={chip === 'all' ? config.empty : 'Try another filter.'}
      action={chip === 'all' ? undefined : { label: 'Show all', onPress: () => setChip('all') }}
      style={styles.inset}
    />
  );

  const renderItem = ({ item }: { item: Item }): ReactElement => {
    switch (config.kind) {
      case 'trips': {
        const t = item as TripCardData;
        return (
          <View style={styles.inset}>
            <PhotoCard
              image={{ uri: api.media.url(t.cover_url) ?? undefined }}
              title={tripTitle(t.title, t.duration_minutes)}
              subtitle={t.provider_type === 'solo_pro' ? `${t.business_name}, local guide` : t.business_name}
              price={tripPrice(t.price_amount, t.currency, t.price_unit) ?? undefined}
              pill={{ label: seatsText(t.seats_left), variant: 'lime' }}
              extraPills={[{ label: tripRunnerLabel(t.provider_type), variant: 'card' }]}
              priceLayout="beside"
              width="100%"
              height={v2Home.tripListHeight}
              onPress={() => router.push({ pathname: '/trip/[id]', params: { id: t.id } })}
            />
          </View>
        );
      }
      case 'picks': {
        const p = item as PickData;
        return (
          <View style={styles.inset}>
            <DiscoveryRow image={api.media.url(p.cover_url)} {...pickRow(p)} onPress={() => openPick(p)} />
          </View>
        );
      }
      case 'pros': {
        const p = item as ProviderCardData;
        const bookings = Number(p.booking_count) || 0;
        return (
          <View style={styles.inset}>
            <DiscoveryRow
              image={api.media.url(p.logo_url ?? p.cover_url)}
              imageShape="avatar"
              title={p.name}
              subtitle={[p.tagline ?? p.category_name, bookings ? `${bookings} booking${bookings === 1 ? '' : 's'}` : null].filter(Boolean).join(' · ')}
              rating={ratingText(p.rating_avg)}
              price={priceText(p.from_price, p.currency)}
              pill={p.is_verified ? { label: 'Verified', variant: 'limeSoft' } : null}
              onPress={() => openBusiness(p.slug)}
            />
          </View>
        );
      }
      default: {
        const p = item as ProviderCardData;
        return (
          <View style={styles.inset}>
            <DiscoveryRow
              image={api.media.url(p.cover_url ?? p.logo_url)}
              title={p.name}
              subtitle={providerSubtitle(p)}
              rating={ratingText(p.rating_avg)}
              price={priceText(p.from_price, p.currency, true)}
              pill={providerPill(p.provider_type, 'row')}
              onPress={() => openBusiness(p.slug)}
            />
          </View>
        );
      }
    }
  };

  return (
    <View style={styles.screen}>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        ItemSeparatorComponent={trips ? TripSeparator : RowSeparator}
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingBottom: insets.bottom + v2Space.screenBottom }}
        refreshing={list.isRefetching}
        onRefresh={() => void list.refetch()}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

function RowSeparator() {
  return <View style={{ height: v2Home.listGap }} />;
}

function TripSeparator() {
  return <View style={{ height: v2Home.railGap }} />;
}

const styles = {
  ...StyleSheet.create({
    screen: { flex: 1, backgroundColor: v2Colors.bg },
    inset: { paddingHorizontal: v2Space.screenX },
    header: { marginBottom: v2Home.chipsToList },
  }),
  gap: (trips: boolean) => ({ gap: trips ? v2Home.railGap : v2Home.listGap }),
};
