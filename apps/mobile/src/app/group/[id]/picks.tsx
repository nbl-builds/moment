import { v2Colors, v2GroupInside, v2Space } from '@moment/shared';
import { useLocalSearchParams } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, EmptyState, PageTitle } from '@/components/v2';
import { itemView } from '@/features/bucket-list/labels';
import { PickCard } from '@/features/groups/components/pick-card';
import { useGroup, useGroupPicks } from '@/features/groups/queries';
import { useSuggestSheet } from '@/features/groups/suggest-sheet';
import { Skeleton } from '@/features/home/components/skeleton';

const S = v2GroupInside;

/** "Picked for <group>" > See all: every pick, full width, with Suggest. */
export default function GroupPicksScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const group = useGroup(id);
  const picks = useGroupPicks(id);
  const { openSuggest } = useSuggestSheet();
  const g = group.data;

  let body;
  if (picks.isPending) {
    body = [0, 1].map((i) => <Skeleton key={i} width="100%" height={S.pickPhoto + S.pickPadding * 4} radius={S.pickRadius} />);
  } else if (picks.isError) {
    body = <EmptyState title="Couldn’t load picks" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void picks.refetch() }} />;
  } else if (!picks.data?.length) {
    body = <EmptyState title="No picks yet" body="Add interests on For you and we’ll pick places that fit everyone." />;
  } else {
    body = picks.data.map((p) => {
      const view = itemView({ id: p.listing.id, listing: p.listing, business: null });
      if (!view) return null;
      return (
        <PickCard
          key={p.listing.id}
          item={view}
          fits={p.fits}
          members={p.members}
          style={styles.full}
          onSuggest={() =>
            openSuggest({
              target: { kind: 'listing', id: p.listing.id },
              preview: { name: view.title, subtitle: [view.subtitle, view.price].filter(Boolean).join(' · '), image: view.image },
              groupId: id,
            })
          }
        />
      );
    });
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: insets.bottom + v2Space.screenBottom }}
      refreshControl={<RefreshControl refreshing={picks.isRefetching} onRefresh={() => void picks.refetch()} />}
    >
      <BackButton />
      <PageTitle title={g ? `Picked for ${g.name}` : 'Picks'} subtitle="Fits the group’s type, interests and quiz results" />
      <View style={styles.list}>{body}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  list: { gap: S.pickGap },
  full: { width: '100%' },
});
