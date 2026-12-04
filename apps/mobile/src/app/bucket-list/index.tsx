import { v2BucketList, v2Colors, v2Opacity, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/ui';
import { BackButton, EmptyState, PageTitle, V2Text } from '@/components/v2';
import { useLoginSheet } from '@/features/auth/login-sheet-provider';
import { useSession } from '@/features/auth/use-session';
import { useBucketSheets } from '@/features/bucket-list/bucket-sheets';
import { BucketEmptyArt } from '@/features/bucket-list/components/empty-art';
import { BucketListCard, NewListTile } from '@/features/bucket-list/components/list-card';
import { listLine, listsSummary } from '@/features/bucket-list/labels';
import { GroupShareSheet } from '@/features/bucket-list/components/collab-sheets';
import { useBucketLists, type BucketListRow } from '@/features/bucket-list/queries';
import { Skeleton } from '@/features/home/components/skeleton';

const B = v2BucketList;

/** Pairs for the two-column grid; the New list tile takes the slot after the last list. */
function pairs<T>(items: T[]): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += 2) out.push(items.slice(i, i + 2));
  return out;
}

/**
 * Bucket List (Lists 1999:3162, Empty 1999:3240): a grid of lists as photo
 * collages with "6 places · Shared", a dashed New list tile and "Plan it with
 * your crew" (share a list with a group). Lists friends invited me to edit
 * show too. Opened from Home's Saved button and Menu.
 */
export default function BucketListScreen() {
  const insets = useSafeAreaInsets();
  const session = useSession();
  const { openLoginSheet } = useLoginSheet();
  const lists = useBucketLists();
  const { openNewList } = useBucketSheets();

  const rows = lists.data ?? [];
  const saved = rows.reduce((n, r) => n + r.itemCount, 0);
  const open = (l: BucketListRow) => router.push({ pathname: '/bucket-list/[id]', params: { id: l.id } });
  const [shareOpen, setShareOpen] = useState(false);
  const planWithGroup = () => setShareOpen(true);

  let body;
  if (session === null) {
    body = (
      <EmptyState
        art={<BucketEmptyArt />}
        title="Log in to see your lists"
        body="Save shops, pros and trips you love and keep them in lists."
        action={{ label: 'Log in', onPress: () => openLoginSheet({ reason: 'save' }) }}
        style={styles.empty}
      />
    );
  } else if (session === undefined || lists.isPending) {
    body = (
      <View style={styles.grid}>
        <View style={styles.row}>
          <Skeleton width="48%" height={B.collageHeight} radius={v2Radii.card} />
          <Skeleton width="48%" height={B.collageHeight} radius={v2Radii.card} />
        </View>
      </View>
    );
  } else if (lists.isError) {
    body = (
      <EmptyState
        title="Couldn’t load your lists"
        body="Check your connection and try again."
        action={{ label: 'Try again', onPress: () => void lists.refetch() }}
        style={styles.empty}
      />
    );
  } else if (rows.length === 0) {
    body = (
      <EmptyState
        art={<BucketEmptyArt />}
        title="Save what you love"
        body="Tap the heart on any shop, pro or trip to keep it here. Make lists, then share them with your group."
        action={{ label: 'Explore Moment', onPress: () => router.navigate('/home') }}
        style={styles.empty}
      />
    );
  } else {
    const cells: (BucketListRow | 'new')[] = [...rows, 'new'];
    body = (
      <View style={styles.grid}>
        {pairs(cells).map((pair, i) => (
          <View key={i} style={styles.row}>
            {pair.map((cell) =>
              cell === 'new' ? (
                <NewListTile key="new" onPress={openNewList} />
              ) : (
                <BucketListCard key={cell.id} name={cell.name} meta={listLine(cell, cell.itemCount)} photos={cell.photos} onPress={() => open(cell)} />
              ),
            )}
            {pair.length === 1 ? <View style={styles.flex} /> : null}
          </View>
        ))}
        <View style={styles.plan}>
          <View style={styles.flex}>
            <V2Text variant="body16Bold" color="textOnDark">
              Plan it with your crew
            </V2Text>
            <V2Text variant="body12Medium" color="mutedOnDark">
              Share a list to a group and everyone votes on where to go.
            </V2Text>
          </View>
          <Pressable onPress={planWithGroup} accessibilityRole="button" accessibilityLabel="Share a list to a group" style={({ pressed }) => [styles.key, pressed && styles.pressed]}>
            <V2Text variant="body14Bold" color="dark">
              Share
            </V2Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const hasLists = rows.length > 0;
  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingBottom: insets.bottom + v2Space.screenBottom, paddingHorizontal: v2Space.screenX }}
        refreshControl={session ? <RefreshControl refreshing={lists.isRefetching} onRefresh={() => void lists.refetch()} /> : undefined}
      >
        <View style={styles.top}>
          <BackButton />
          {hasLists ? (
            <Pressable onPress={openNewList} accessibilityRole="button" accessibilityLabel="New list" style={({ pressed }) => [styles.circle, pressed && styles.pressed]}>
              <Icon name="v2-plus" size={B.plusIcon} v2Color="dark" />
            </Pressable>
          ) : null}
        </View>
        <PageTitle
          title="Bucket List"
          subtitle={hasLists ? listsSummary(rows.length, saved) : undefined}
          style={{ marginBottom: hasLists ? B.titleToGrid : B.titleToEmpty }}
        />
        {body}
      </ScrollView>
      <GroupShareSheet visible={shareOpen} onClose={() => setShareOpen(false)} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  flex: { flex: 1 },
  pressed: { opacity: v2Opacity.pressed },
  top: { flexDirection: 'row', justifyContent: 'space-between' },
  circle: {
    width: v2Sizes.backButton,
    height: v2Sizes.backButton,
    borderRadius: v2Radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.card,
  },
  empty: { paddingHorizontal: B.emptyX, paddingVertical: B.emptyY },
  grid: { gap: B.rowGap },
  row: { flexDirection: 'row', gap: B.colGap },
  plan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: B.planGap,
    padding: B.planPadding,
    borderRadius: v2Radii.cardLg,
    backgroundColor: v2Colors.dark,
  },
  key: { paddingHorizontal: B.keyX, paddingVertical: B.keyY, borderRadius: v2Radii.tile, backgroundColor: v2Colors.lime },
});
