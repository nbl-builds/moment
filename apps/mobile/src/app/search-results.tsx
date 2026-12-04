import { v2Colors, v2Radii, v2Search, v2Space } from '@moment/shared';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ActivityIndicator, FlatList, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/ui/icon';
import { BackButton, Chip, SearchField, V2Text } from '@/components/v2';
import { Skeleton } from '@/features/home/components/skeleton';
import { useBucketList } from '@/features/home/use-bucket-list';
import { useUserPlace } from '@/features/home/use-user-place';
import { NoResults } from '@/features/search/components/no-results';
import { ResultCard } from '@/features/search/components/result-card';
import {
  activeFilterCount,
  clearFilters,
  decodeFilters,
  encodeFilters,
  NEAR_ME_KM,
  UNDER_PRICE,
  whereLabel,
  type SearchFilterState,
} from '@/features/search/filters';
import { openResult, resultCard, underPriceLabel } from '@/features/search/labels';
import { ensureLocation } from '@/features/search/location';
import { matchingProviderIds, searchPage, searchRadiusKm, type SearchResult } from '@/features/search/search';

/**
 * Search results (2003:3005) and No results (2003:3123). The field reopens
 * Search with the text; the chips are Filters plus shortcuts (Near me, Open
 * now, Solo pros, Under Rs 5k) for the same filters.
 */
export default function SearchResultsScreen() {
  const params = useLocalSearchParams<{ filters?: string }>();
  const filters = useMemo(() => decodeFilters(params.filters), [params.filters]);
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { place, ready } = useUserPlace();
  const bucket = useBucketList();
  const coords = place.coords;
  const key = encodeFilters(filters);

  const providers = useQuery({
    queryKey: ['search-providers', key, coords?.lat, coords?.lng],
    queryFn: () => matchingProviderIds(filters, coords),
    enabled: ready,
  });
  const results = useInfiniteQuery({
    queryKey: ['search', key, coords?.lat, coords?.lng],
    queryFn: ({ pageParam }) => searchPage(filters, providers.data ?? null, coords, pageParam),
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextOffset ?? undefined,
    enabled: ready && providers.isSuccess,
  });

  const items = results.data?.pages.flatMap((p) => p.items) ?? [];
  const total = results.data?.pages[0]?.total ?? 0;
  const distanceKm = (id: string) => results.data?.pages.find((p) => p.distances.has(id))?.distances.get(id);
  const count = activeFilterCount(filters);
  const pending = !ready || providers.isPending || results.isPending;
  const failed = providers.isError || results.isError;
  const empty = !pending && !failed && items.length === 0;

  const setFilters = (next: SearchFilterState) => router.setParams({ filters: encodeFilters(next) });
  const openFilters = () => router.push({ pathname: '/filters', params: { filters: key, from: 'results' } });
  const editText = () => router.push({ pathname: '/search', params: { filters: key } });

  const toggleNearMe = async () => {
    if (filters.maxDistanceKm !== null) return setFilters({ ...filters, maxDistanceKm: null });
    if (!coords && !(await ensureLocation(queryClient))) return;
    setFilters({ ...filters, maxDistanceKm: NEAR_ME_KM });
  };

  const countLine = () => {
    const n = `${total} ${total === 1 ? 'result' : 'results'}`;
    if (searchRadiusKm(filters, coords) !== null || filters.where?.kind === 'near') return `${n} near you`;
    if (filters.where?.kind === 'place') return `${n} ${filters.where.area ? 'near' : 'in'} ${whereLabel(filters.where)}`;
    return n;
  };

  // The no-results frame has no chips; they stay when filters are set so they can be changed.
  const showChips = !(empty && count === 0);

  const header = (
    <View>
      {showChips ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipsScroll} contentContainerStyle={styles.chips}>
          <Chip
            label={count > 0 ? `Filters · ${count}` : 'Filters'}
            onPress={openFilters}
            labelColor="textOnDark"
            leading={<Icon name="v2-filter" size={v2Search.chipIcon} v2Color="lime" />}
            accessibilityLabel={count > 0 ? `Filters, ${count} set` : 'Filters'}
          />
          <Chip label="Near me" role="checkbox" selected={filters.maxDistanceKm !== null} onPress={() => void toggleNearMe()} />
          <Chip label="Open now" role="checkbox" selected={filters.openNow} onPress={() => setFilters({ ...filters, openNow: !filters.openNow })} />
          <Chip label="Solo pros" role="checkbox" selected={filters.soloOnly} onPress={() => setFilters({ ...filters, soloOnly: !filters.soloOnly })} />
          <Chip
            label={underPriceLabel}
            role="checkbox"
            selected={filters.maxPrice !== null && filters.maxPrice <= UNDER_PRICE}
            onPress={() => setFilters({ ...filters, maxPrice: filters.maxPrice !== null && filters.maxPrice <= UNDER_PRICE ? null : UNDER_PRICE })}
          />
        </ScrollView>
      ) : null}
      {!pending && !failed && !empty ? (
        <V2Text variant="body14Medium" color="muted" style={styles.count}>
          {countLine()}
        </V2Text>
      ) : null}
    </View>
  );

  const renderItem = ({ item }: { item: SearchResult }) => {
    const card = resultCard(item, distanceKm(item.id));
    return (
      <ResultCard
        {...card}
        saved={bucket.isSaved(item.id)}
        onPress={() => openResult(item)}
        onToggleSaved={() => bucket.toggle(item.id, { name: card.title, subtitle: card.subtitle, image: card.image })}
      />
    );
  };

  const emptyTop = { marginTop: showChips ? v2Search.sectionGap : v2Search.headerToContent };
  const state = pending ? (
    <View style={styles.list}>
      <Skeleton width="100%" height={SKELETON_HEIGHT} radius={v2Radii.card} />
      <Skeleton width="100%" height={SKELETON_HEIGHT} radius={v2Radii.card} />
    </View>
  ) : failed ? (
    <NoResults
      title="Couldn’t load results"
      body="Check your connection and try again."
      action={{ label: 'Try again', onPress: () => void (providers.isError ? providers.refetch() : results.refetch()) }}
    />
  ) : (
    <NoResults
      title={filters.query ? `Nothing for “${filters.query}” yet` : 'Nothing here yet'}
      body="Try a nearby area or fewer filters. Know a great place? Tell us and we'll bring it to Moment."
      action={{ label: 'Recommend a place', onPress: () => router.push('/recommend') }}
      secondary={count > 0 ? { label: 'Clear filters', onPress: () => setFilters(clearFilters(filters)) } : undefined}
    />
  );
  const listEmpty = <View style={emptyTop}>{state}</View>;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + v2Space.headerTop }]}>
      <View style={styles.header}>
        <BackButton />
        <SearchField
          value={filters.query ?? ''}
          placeholder="Search salons, tutors, trips"
          onPressField={editText}
          onClear={() => setFilters({ ...filters, query: null })}
          style={styles.field}
        />
      </View>
      <FlatList
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={header}
        ListEmptyComponent={listEmpty}
        ItemSeparatorComponent={Separator}
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + v2Space.titleBottom }]}
        refreshing={results.isRefetching && !results.isFetchingNextPage}
        onRefresh={() => void providers.refetch().then(() => results.refetch())}
        onEndReached={() => results.hasNextPage && !results.isFetchingNextPage && void results.fetchNextPage()}
        onEndReachedThreshold={0.6}
        ListFooterComponent={results.isFetchingNextPage ? <ActivityIndicator style={styles.more} color={v2Colors.dark} /> : undefined}
      />
    </View>
  );
}

/** A result card: the photo and the two-line body (16 + 24 + 18 + 14). */
const SKELETON_HEIGHT = v2Search.resultPhoto + 72;

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: v2Search.fieldGap, paddingHorizontal: v2Space.screenX },
  field: { flex: 1 },
  content: { paddingHorizontal: v2Space.screenX },
  chipsScroll: { flexGrow: 0, marginHorizontal: -v2Space.screenX, marginTop: v2Search.headerToChips },
  chips: { gap: v2Search.chipGap, paddingHorizontal: v2Space.screenX },
  count: { marginTop: v2Search.chipsToCount, marginBottom: v2Search.countToList },
  list: { gap: v2Search.resultGap },
  separator: { height: v2Search.resultGap },
  more: { marginTop: v2Search.blockGap },
});
