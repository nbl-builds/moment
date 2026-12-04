import { v2BucketList, v2Colors, v2Opacity, v2Radii, v2Sizes, v2Space, withAlpha } from '@moment/shared';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { Icon, type IconName } from '@/components/ui';
import { BackButton, BottomSheet, Button, EmptyState, HeartCircle, V2Text } from '@/components/v2';
import { ListNameSheet } from '@/features/bucket-list/components/list-name-sheet';
import { OptionRow } from '@/features/bucket-list/components/option-row';
import { itemView, KIND_FILTERS, listLine, placesText, shareLink, type ItemView, type KindFilter } from '@/features/bucket-list/labels';
import { GroupShareSheet, InviteEditorsSheet } from '@/features/bucket-list/components/collab-sheets';
import { toAvatar } from '@/features/groups/components/people';
import { useBucketListDetail, useBucketMutations } from '@/features/bucket-list/queries';
import { Skeleton } from '@/features/home/components/skeleton';
import { useSession } from '@/features/auth/use-session';
import { api } from '@/lib/api';

const B = v2BucketList;
const SCRIM = B.coverScrim.alphas.map((a) => withAlpha(v2Colors.dark, a)) as [string, string, ...string[]];

type Sheet = 'options' | 'rename' | 'delete' | 'invite' | 'group' | 'leave' | null;

/**
 * List detail (1999:3281): the first item's photo as a cover with the name and
 * "6 places · Shared", type pills (All, Trips, Shops, Solo pros), saved items
 * with a lime heart to take them out, and "Start a plan" (shares it with a
 * group; plans come in Phase 8c). Friends invited to edit add and remove
 * places and can leave; group members only view.
 * Share and ⋮ open List options (2000:4171) with Rename (2000:4320) and Delete (2000:4438).
 */
export default function BucketListDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const list = useBucketListDetail(id);
  const me = useSession()?.user.id;
  const { addToList, removeFromList, renameList, deleteList, setVisibility } = useBucketMutations();
  const [kind, setKind] = useState<KindFilter>('all');
  const [sheet, setSheet] = useState<Sheet>(null);
  const close = () => setSheet(null);

  const data = list.data;
  const items = (data?.items ?? []).map(itemView).filter((v): v is ItemView => v !== null);
  const shown = kind === 'all' ? items : items.filter((i) => i.kind === kind);
  const count = (k: KindFilter) => (k === 'all' ? items.length : items.filter((i) => i.kind === k).length);
  const pills = KIND_FILTERS.filter((f) => f.value === 'all' || count(f.value) > 0);
  const cover = items[0]?.image ?? null;
  const meta = data ? listLine(data, items.length) : '';
  const role = data?.role ?? 'viewer';
  const isOwner = role === 'owner';

  const unsave = (item: ItemView) => {
    if (!data) return;
    removeFromList.mutate({ listId: data.id, target: item.target });
    showToast(`Removed from ${data.name}`, { label: 'Undo', onPress: () => addToList.mutate({ listId: data.id, target: item.target }) });
  };

  /** Share a link (2000:4284): anyone with it can view, so a private list becomes shared. */
  const share = async () => {
    if (!data) return;
    close();
    if (data.visibility !== 'shared') setVisibility.mutate({ listId: data.id, visibility: 'shared' });
    try {
      await Share.share({ message: `${data.name} on Moment: ${shareLink(data.share_token)}` });
    } catch {
      showToast('Couldn’t open sharing');
    }
  };

  const invite = () => setSheet('invite');

  /** "Start a plan": a plan in the list's group with its places to vote on; first share the list with a group. */
  const startPlan = () => {
    if (data?.group) {
      router.push({ pathname: '/group/[id]/plan-new', params: { id: data.group.id, listId: data.id } });
      return;
    }
    if (isOwner) setSheet('group');
    else showToast('Ask the list owner to share it with a group');
  };

  const leaveList = async () => {
    if (!me) return;
    close();
    try {
      await api.bucketList.removeEditor(id, me);
      showToast(`You left ${data?.name ?? 'the list'}`);
      router.back();
    } catch {
      showToast('Couldn’t leave the list. Please try again.');
    }
  };

  const remove = () => {
    if (!data) return;
    deleteList.mutate(data.id);
    close();
    showToast(`Deleted ${data.name}`);
    router.back();
  };

  let body;
  if (list.isPending) {
    body = (
      <View style={styles.items}>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} width="100%" height={B.itemPhoto + B.itemPadding * 2} radius={B.itemRadius} />
        ))}
      </View>
    );
  } else if (list.isError) {
    body = <EmptyState title="Couldn’t load this list" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void list.refetch() }} />;
  } else if (items.length === 0) {
    body = (
      <EmptyState
        title="Nothing saved here yet"
        body="Tap the heart on any shop, pro or trip and pick this list."
        action={{ label: 'Explore Moment', onPress: () => router.navigate('/home') }}
      />
    );
  } else {
    body = (
      <>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills} style={styles.pillsRow}>
          {pills.map((p) => {
            const on = p.value === kind;
            return (
              <Pressable
                key={p.value}
                onPress={() => setKind(p.value)}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                style={({ pressed }) => [styles.pill, on && styles.pillOn, pressed && styles.pressed]}
              >
                <V2Text variant="body12Bold" color={on ? 'lime' : 'dark'}>{`${p.label} ${count(p.value)}`}</V2Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <View style={styles.items}>
          {shown.map((item) => (
            <ItemRow key={item.id} item={item} onUnsave={role === 'viewer' ? undefined : () => unsave(item)} />
          ))}
        </View>
      </>
    );
  }

  const topIcon = (icon: IconName, label: string, onPress: () => void) => (
    <Pressable onPress={onPress} disabled={!data} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.circle, pressed && styles.pressed]}>
      <Icon name={icon} size={B.topIcon} v2Color="dark" />
    </Pressable>
  );
  // Faces on the cover: people invited to edit, then the group it is shared with.
  const faceMap = new Map<string, { id: string; display_name: string; avatar_url: string | null }>();
  for (const e of data?.editors ?? []) if (e.profile) faceMap.set(e.user_id, e.profile);
  for (const m of data?.group?.members ?? []) if (m.status === 'active' && m.profile) faceMap.set(m.user_id, m.profile);
  const faces = [...faceMap.values()].map(toAvatar);
  const hasBar = items.length > 0;

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + (hasBar ? v2Sizes.stickyBarSpace : v2Space.screenBottom) }}
        refreshControl={<RefreshControl refreshing={list.isRefetching} onRefresh={() => void list.refetch()} />}
      >
        <View style={[styles.cover, { height: B.coverHeight + insets.top }]}>
          {cover ? <Image source={cover} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
          <LinearGradient colors={SCRIM} locations={B.coverScrim.locations} style={StyleSheet.absoluteFill} pointerEvents="none" />
          <V2Text variant="h2" color="textOnDark" numberOfLines={2} accessibilityRole="header">
            {data?.name ?? ''}
          </V2Text>
          {data ? (
            <View style={styles.sharedRow}>
              {faces.length > 0 ? (
                <View style={styles.faces}>
                  {faces.slice(0, 3).map((p, i) => (
                    <View key={p.id} style={[styles.face, i > 0 && styles.faceOverlap]}>
                      {p.photo ? <Image source={p.photo} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
                    </View>
                  ))}
                </View>
              ) : null}
              <V2Text variant="body12Medium" color="textOnDark">
                {meta}
              </V2Text>
            </View>
          ) : null}
        </View>
        <View style={styles.content}>{body}</View>
      </ScrollView>

      <View style={[styles.topButtons, { top: insets.top + v2Space.headerTop }]} pointerEvents="box-none">
        <BackButton />
        <View style={styles.topRight}>
          {isOwner ? topIcon('v2-share', 'Share list', () => void share()) : null}
          {role !== 'viewer' ? topIcon('v2-more-vertical', 'List options', () => setSheet('options')) : null}
        </View>
      </View>

      {hasBar ? (
        <View style={styles.barWrap} pointerEvents="box-none">
          <LinearGradient
            pointerEvents="none"
            colors={[withAlpha(v2Colors.bg, 0), v2Colors.bg, v2Colors.bg]}
            locations={[0, 0.4, 1]}
            style={[styles.fade, { height: v2Sizes.fade + Math.max(insets.bottom, v2Space.stack) }]}
          />
          <View style={[styles.bar, { marginBottom: Math.max(insets.bottom, v2Space.stack) }]}>
            <View style={styles.flex}>
              <V2Text variant="body14Bold" color="textOnDark">
                Plan a trip from this list
              </V2Text>
              <V2Text variant="body12Medium" color="mutedOnDark">
                Your group votes on the favourites
              </V2Text>
            </View>
            <Pressable onPress={startPlan} accessibilityRole="button" accessibilityLabel="Start a plan" style={({ pressed }) => [styles.barKey, pressed && styles.pressed]}>
              <V2Text variant="body14Bold" color="dark">
                Start a plan
              </V2Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* List options (2000:4278) */}
      <BottomSheet visible={sheet === 'options'} onRequestClose={close} title={data?.name} subtitle={meta}>
        {isOwner ? (
          <>
            <OptionRow icon="v2-share" title="Share a link" subtitle="Anyone with the link can view" onPress={() => void share()} />
            <OptionRow icon="v2-users" title="Invite to edit" subtitle="Friends can add and remove places" onPress={invite} />
            <OptionRow
              icon="v2-users"
              title={data?.group ? `Shared with ${data.group.name}` : 'Share with a group'}
              subtitle={data?.group ? 'Change or stop sharing' : 'Members see it and suggest from it'}
              onPress={() => setSheet('group')}
            />
            <OptionRow icon="v2-pencil" title="Rename list" onPress={() => setSheet('rename')} />
            <OptionRow icon="v2-trash" title="Delete list" onPress={() => setSheet('delete')} destructive />
          </>
        ) : (
          <OptionRow icon="v2-trash" title="Leave list" subtitle={`You stop editing ${data?.ownerName ? `${data.ownerName.split(' ')[0]}’s` : 'this'} list`} onPress={() => void leaveList()} destructive />
        )}
      </BottomSheet>

      <InviteEditorsSheet visible={sheet === 'invite'} listId={id} editors={data?.editors ?? []} onClose={close} />
      <GroupShareSheet visible={sheet === 'group'} listId={id} onClose={close} />

      {/* Rename (2000:4427) */}
      <ListNameSheet
        visible={sheet === 'rename'}
        mode="rename"
        initialName={data?.name ?? ''}
        onSubmit={(name) => {
          if (data && name !== data.name) renameList.mutate({ listId: data.id, name });
          close();
        }}
        onClose={() => setSheet('options')}
      />

      {/* Delete (2000:4545) */}
      <BottomSheet visible={sheet === 'delete'} onRequestClose={() => setSheet('options')} accessibilityLabel="Delete this list?">
        <View style={styles.center}>
          <View style={styles.trash}>
            <Icon name="v2-trash" size={B.deleteIcon} v2Color="orangeText" />
          </View>
          <V2Text variant="h3" color="dark" align="center" accessibilityRole="header">
            Delete this list?
          </V2Text>
          <V2Text variant="body14Medium" color="muted" align="center">
            {`The ${placesText(items.length)} in it stay on Moment.${data?.visibility === 'shared' ? ' People you shared it with lose access too.' : ''}`}
          </V2Text>
        </View>
        <Button label="Delete list" variant="orange" onPress={remove} loading={deleteList.isPending} />
        <Button label="Keep it" variant="grey" onPress={() => setSheet('options')} />
      </BottomSheet>
    </View>
  );
}

/** Saved item (1999:3345): 84pt photo, title, "Shop · F-6, Islamabad", price and rating, lime heart. */
function ItemRow({ item, onUnsave }: { item: ItemView; onUnsave?: () => void }) {
  return (
    <Pressable
      onPress={item.open}
      accessibilityRole="button"
      accessibilityLabel={[item.title, item.subtitle, item.price, item.rating ? `rated ${item.rating}` : null].filter(Boolean).join(', ')}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
    >
      <View style={styles.itemPhoto}>{item.image ? <Image source={item.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}</View>
      <View style={styles.itemText}>
        <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
          {item.title}
        </V2Text>
        <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
          {item.subtitle}
        </V2Text>
        {item.price || item.rating ? (
          <View style={styles.priceRow}>
            {item.price ? (
              <V2Text variant="body14Bold" color="dark">
                {item.price}
              </V2Text>
            ) : null}
            {item.rating ? (
              <View style={styles.rating}>
                <Icon name="v2-star-solid" size={B.star} v2Color="orange" />
                <V2Text variant="body12Bold" color="dark">
                  {item.rating}
                </V2Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
      {onUnsave ? (
        <Pressable onPress={onUnsave} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Remove ${item.title} from this list`} style={({ pressed }) => pressed && styles.pressed}>
          <HeartCircle saved />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  flex: { flex: 1 },
  pressed: { opacity: v2Opacity.pressed },
  cover: {
    justifyContent: 'flex-end',
    gap: B.coverTitleGap,
    paddingHorizontal: v2Space.screenX,
    paddingBottom: B.coverPadding,
    backgroundColor: v2Colors.dark,
    overflow: 'hidden',
  },
  sharedRow: { flexDirection: 'row', alignItems: 'center', gap: B.faceGap },
  faces: { flexDirection: 'row' },
  face: {
    width: B.face,
    height: B.face,
    borderRadius: v2Radii.round,
    borderWidth: v2Sizes.avatarBorder,
    borderColor: v2Colors.card,
    overflow: 'hidden',
    backgroundColor: v2Colors.bg,
  },
  faceOverlap: { marginLeft: -v2Sizes.avatarOverlap },
  topButtons: { position: 'absolute', left: v2Space.screenX, right: v2Space.screenX, flexDirection: 'row', justifyContent: 'space-between' },
  topRight: { flexDirection: 'row', gap: B.topGap },
  circle: {
    width: v2Sizes.backButton,
    height: v2Sizes.backButton,
    borderRadius: v2Radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.card,
  },
  content: { paddingHorizontal: v2Space.screenX, paddingTop: B.coverToPills },
  pillsRow: { marginHorizontal: -v2Space.screenX, marginBottom: B.itemGap },
  pills: { gap: B.pillGap, paddingHorizontal: v2Space.screenX },
  pill: { paddingHorizontal: B.pillX, paddingVertical: B.pillY, borderRadius: v2Radii.pill, backgroundColor: v2Colors.card },
  pillOn: { backgroundColor: v2Colors.dark },
  items: { gap: B.itemGap },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: B.itemGap,
    padding: B.itemPadding,
    borderRadius: B.itemRadius,
    backgroundColor: v2Colors.card,
  },
  itemPhoto: { width: B.itemPhoto, height: B.itemPhoto, borderRadius: B.itemPhotoRadius, overflow: 'hidden', backgroundColor: v2Colors.bg },
  itemText: { flex: 1, gap: B.itemTextGap },
  priceRow: { flexDirection: 'row', alignItems: 'center', gap: B.priceGap },
  rating: { flexDirection: 'row', alignItems: 'center', gap: B.starGap },
  barWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, justifyContent: 'flex-end' },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: B.itemGap,
    marginHorizontal: v2Space.screenX,
    paddingHorizontal: B.barX,
    paddingVertical: B.barY,
    borderRadius: B.barRadius,
    backgroundColor: v2Colors.dark,
  },
  barKey: { paddingHorizontal: B.barKeyX, paddingVertical: B.barKeyY, borderRadius: v2Radii.tile, backgroundColor: v2Colors.lime },
  center: { alignItems: 'center', gap: B.centerGap },
  trash: {
    width: B.deleteCircle,
    height: B.deleteCircle,
    borderRadius: v2Radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.orangeSoft,
  },
});
