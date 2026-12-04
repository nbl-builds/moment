import { formatTime, toLocalDate, v2Bookings, v2Colors, v2GroupInside, v2Opacity, v2Radii, v2Space, v2Trips } from '@moment/shared';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { Icon } from '@/components/ui/icon';
import { BackButton, Button, EmptyState, Pill, SegmentedControl, V2Text } from '@/components/v2';
import { useGuestGate } from '@/features/auth/guest-gate';
import { useSession } from '@/features/auth/use-session';
import { Bubble, TypingBubble, type ChatItem } from '@/features/chat/bubble';
import { Composer } from '@/features/chat/composer';
import { dayKey, messageDay } from '@/features/chat/format';
import { photoPaths, useLiveChat } from '@/features/chat/use-live-chat';
import { firstName } from '@/features/groups/labels';
import { useGroup, useGroupConversation } from '@/features/groups/queries';
import { Skeleton } from '@/features/home/components/skeleton';
import { shortDate } from '@/features/plans/labels';
import { Itinerary } from '@/features/trips/components/itinerary';
import { initials, startsInLine, updateTime } from '@/features/trips/labels';
import { usePacked, useSetPacked, useTripGroup, useTripUpdates, type TripGroup, type TripUpdate } from '@/features/trips/queries';
import { api } from '@/lib/api';

const T = v2Trips;
const C = v2Bookings;
const S = v2GroupInside;

type Tab = 'updates' | 'itinerary' | 'bring' | 'chat';
const TABS = [
  { value: 'updates', label: 'Updates' },
  { value: 'itinerary', label: 'Itinerary' },
  { value: 'bring', label: 'To bring' },
  { value: 'chat', label: 'Chat' },
] as const;

/**
 * Trip group (hosted) (2012:2588): the group the tour company runs for one
 * departure. Updates from the host (pinned first), the itinerary, a packing
 * list each traveller ticks, and the group chat where the host's messages
 * carry an Official badge. Travellers can't leave or rename it.
 */
export default function TripGroupScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useSession();
  const me = session?.user.id;
  const insets = useSafeAreaInsets();
  const tg = useTripGroup(id);
  const { requireAccount } = useGuestGate();
  const [tab, setTab] = useState<Tab>('updates');

  const g = tg.data;
  if (!g || !me) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, gap: v2Space.stack }]}>
        <BackButton />
        {session === null ? (
          <EmptyState
            title="Log in to see your trip"
            body="Your trip group, updates from the host and the group chat are here once you log in."
            action={{ label: 'Log in', onPress: () => requireAccount('join', () => void tg.refetch(), { pathname: '/trip-group/[id]', params: { id } }) }}
          />
        ) : tg.isError ? (
          <EmptyState title="Couldn’t open the trip group" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void tg.refetch() }} />
        ) : (
          [0, 1, 2].map((i) => <Skeleton key={i} width="100%" height={T.cover / 3} radius={T.sectionRadius} tone="white" />)
        )}
      </View>
    );
  }

  const listing = g.slot?.listing ?? null;
  const photo = api.media.url(g.cover_url ?? [...(listing?.media ?? [])].sort((a, b) => a.sort_order - b.sort_order)[0]?.url ?? null);
  const host = g.host?.name ?? 'Your host';
  const travellers = g.slot?.seats_booked ?? 0;

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.top, { paddingTop: insets.top + v2Space.headerTop }]}>
        <View style={styles.header}>
          <BackButton />
          <View style={styles.photo}>{photo ? <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}</View>
          <View style={styles.flex} accessible accessibilityRole="header" accessibilityLabel={`${g.name}, ${host}, ${travellers} travellers`}>
            <V2Text variant="body16Bold" color="dark" numberOfLines={1}>
              {g.name.replace(/ & /g, ' and ')}
            </V2Text>
            <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
              {`${host} · ${travellers} ${travellers === 1 ? 'traveller' : 'travellers'}`}
            </V2Text>
          </View>
        </View>
        <SegmentedControl options={TABS} value={tab} onChange={setTab} tone="dark" size="sm" />
      </View>

      {tab === 'chat' ? (
        <TripChat group={g} me={me} />
      ) : (
        <>
          {tab === 'updates' ? <UpdatesTab group={g} onOpenBring={() => setTab('bring')} /> : null}
          {tab === 'itinerary' ? <ItineraryTab group={g} /> : null}
          {tab === 'bring' ? <BringTab group={g} /> : null}
          <Pressable
            onPress={() => setTab('chat')}
            accessibilityRole="button"
            accessibilityLabel="Message the group"
            style={({ pressed }) => [styles.fakeComposer, { marginBottom: insets.bottom + v2Space.stack }, pressed && styles.pressed]}
          >
            <View style={styles.fakeField}>
              <V2Text variant="body14Medium" color="subtle">
                Message the group
              </V2Text>
            </View>
            <View style={styles.send}>
              <Icon name="v2-chat" size={T.composerIcon} v2Color="dark" />
            </View>
          </Pressable>
        </>
      )}
    </KeyboardAvoidingView>
  );
}

/** "Leaves Faizabad, 6:00 AM, 18 Dec". */
function leavesLine(g: TripGroup) {
  if (!g.slot) return null;
  const where = g.slot.listing?.meeting_point_notes?.trim();
  const when = `${formatTime(g.slot.starts_at)}, ${shortDate(toLocalDate(g.slot.starts_at))}`;
  return where ? `Leaves ${where}, ${when}` : `Leaves ${when}`;
}

function UpdatesTab({ group: g, onOpenBring }: { group: TripGroup; onOpenBring: () => void }) {
  const updates = useTripUpdates(g.id);
  const packed = usePacked(g.id);
  const [now] = useState(() => Date.now());
  const host = g.host;
  const items = g.slot?.listing?.what_to_bring ?? [];
  const ticked = new Set(packed.data ?? []);
  const done = items.filter((x) => ticked.has(x)).length;

  return (
    <ScrollView
      style={styles.flex}
      contentContainerStyle={styles.body}
      refreshControl={<RefreshControl refreshing={updates.isRefetching} onRefresh={() => void updates.refetch()} tintColor={v2Colors.dark} />}
    >
      {g.slot ? (
        <View style={styles.countdown}>
          <View style={styles.flex}>
            <V2Text variant="body16Bold" color="dark">
              {startsInLine(g.slot.starts_at, g.slot.ends_at, now)}
            </V2Text>
            <V2Text variant="body12Medium" color="muted">
              {leavesLine(g)}
            </V2Text>
          </View>
          <Pill label="Official" variant="lime" />
        </View>
      ) : null}

      {updates.isPending ? (
        <Skeleton width="100%" height={T.cover / 4} radius={T.sectionRadius} tone="white" />
      ) : updates.isError ? (
        <EmptyState title="Couldn’t load updates" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void updates.refetch() }} />
      ) : updates.data.length === 0 ? (
        <View style={styles.card}>
          <V2Text variant="body14Medium" color="muted">
            {`${host?.name ?? 'Your host'} will post updates here before the trip.`}
          </V2Text>
        </View>
      ) : (
        updates.data.map((u) => <UpdateCard key={u.id} update={u} host={host} now={now} />)
      )}

      {items.length ? (
        <Pressable onPress={onOpenBring} accessibilityRole="button" accessibilityLabel={`What to bring, ${done} of ${items.length} packed`} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
          <View style={styles.rowBetween}>
            <V2Text variant="body16Bold" color="dark">
              What to bring
            </V2Text>
            <V2Text variant="body12Bold" color="muted">
              {`${done} of ${items.length}`}
            </V2Text>
          </View>
          <View style={styles.chips}>
            {items.map((x) => (
              <BringChip key={x} label={x} packed={ticked.has(x)} />
            ))}
          </View>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

function UpdateCard({ update, host, now }: { update: TripUpdate; host: TripGroup['host']; now: number }) {
  const logo = api.media.url(host?.logo_url ?? null);
  const name = host?.name ?? 'Host';
  return (
    <View style={styles.card} accessible accessibilityLabel={`${name}${update.pinned ? ', pinned' : ''}: ${update.body}`}>
      <View style={styles.updateHead}>
        <View style={styles.tile}>
          {logo ? (
            <Image source={{ uri: logo }} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : (
            <V2Text variant="body12Bold" color="lime">
              {initials(name)}
            </V2Text>
          )}
        </View>
        <View style={styles.flex}>
          <V2Text variant="body14Bold" color="dark" numberOfLines={1}>
            {name}
          </V2Text>
          <V2Text variant="body12Medium" color="muted">
            {updateTime(update.created_at, now, (iso) => formatTime(iso))}
          </V2Text>
        </View>
        {update.pinned ? <Pill label="Pinned" variant="limeSoft" /> : null}
      </View>
      <V2Text variant="body14Medium" color="dark">
        {update.body}
      </V2Text>
    </View>
  );
}

function ItineraryTab({ group: g }: { group: TripGroup }) {
  const steps = g.slot?.listing?.itinerary ?? [];
  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.body}>
      <View style={styles.card}>
        {steps.length ? (
          <Itinerary steps={steps} />
        ) : (
          <V2Text variant="body14Medium" color="muted">
            The host hasn’t shared the day by day plan yet.
          </V2Text>
        )}
      </View>
      {g.slot?.listing ? <Button label="See the trip page" variant="grey" onPress={() => router.push({ pathname: '/trip/[id]', params: { id: g.slot?.listing?.id ?? '', slot: g.slot?.id ?? '' } })} /> : null}
    </ScrollView>
  );
}

function BringTab({ group: g }: { group: TripGroup }) {
  const packed = usePacked(g.id);
  const setPacked = useSetPacked(g.id);
  const items = g.slot?.listing?.what_to_bring ?? [];
  const ticked = new Set(packed.data ?? []);
  const done = items.filter((x) => ticked.has(x)).length;
  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.body}>
      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
            What to bring
          </V2Text>
          <V2Text variant="body12Bold" color="muted">
            {`${done} of ${items.length}`}
          </V2Text>
        </View>
        {items.length ? (
          <>
            <V2Text variant="body12Medium" color="muted">
              Tap what you’ve packed. Only you see your ticks.
            </V2Text>
            <View style={styles.chips}>
              {items.map((x) => (
                <BringChip
                  key={x}
                  label={x}
                  packed={ticked.has(x)}
                  onPress={() => setPacked.mutate({ item: x, packed: !ticked.has(x) }, { onError: () => showToast('Couldn’t save that. Please try again.') })}
                />
              ))}
            </View>
          </>
        ) : (
          <V2Text variant="body14Medium" color="muted">
            The host hasn’t added a packing list yet.
          </V2Text>
        )}
      </View>
    </ScrollView>
  );
}

/** "✓ CNIC copy" dark when packed, grey otherwise (2012:2652). */
function BringChip({ label, packed, onPress }: { label: string; packed: boolean; onPress?: () => void }) {
  const chip = (
    <V2Text variant="body12Bold" color={packed ? 'lime' : 'dark'}>
      {packed ? `✓ ${label}` : label}
    </V2Text>
  );
  const style = [styles.chip, { backgroundColor: v2Colors[packed ? 'dark' : 'bg'] }];
  if (!onPress) return <View style={style}>{chip}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked: packed }} accessibilityLabel={label} style={({ pressed }) => [...style, pressed && styles.pressed]}>
      {chip}
    </Pressable>
  );
}

function TripChat({ group: g, me }: { group: TripGroup; me: string }) {
  const insets = useSafeAreaInsets();
  const members = useGroup(g.id);
  const conversation = useGroupConversation(g.id);
  const chat = useLiveChat(conversation.data, me);
  const people = new Map((members.data?.members ?? []).filter((m) => m.profile).map((m) => [m.user_id, m.profile as NonNullable<(typeof m)['profile']>]));
  const host = g.host;

  const messages = chat.messages.data ?? [];
  const rows: ChatItem[] = [
    ...chat.pending,
    ...messages.map((m): ChatItem => {
      const mine = m.sender_id === me;
      const official = Boolean(m.sender_business_id) || m.sender_id === g.owner_id;
      const p = m.sender_id ? people.get(m.sender_id) : undefined;
      const sender = official
        ? { name: host?.name ?? 'Host', photo: api.media.url(host?.logo_url ?? null), official: true }
        : { name: p ? firstName(p.display_name) : 'Traveller', photo: api.media.url(p?.avatar_url ?? null) };
      return { id: m.id, mine, body: m.body, createdAt: m.created_at, photos: photoPaths(m), sender: mine ? undefined : sender };
    }),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  let list;
  if (conversation.isError || chat.messages.isError) {
    list = (
      <View style={styles.state}>
        <EmptyState title="Couldn’t open the chat" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void (conversation.isError ? conversation.refetch() : chat.messages.refetch()) }} />
      </View>
    );
  } else if (!chat.messages.data && !chat.pending.length) {
    list = (
      <View style={[styles.state, styles.center]}>
        <ActivityIndicator color={v2Colors.dark} />
      </View>
    );
  } else if (rows.length === 0) {
    list = (
      <View style={styles.state}>
        <V2Text variant="h4" color="dark" align="center">
          Say salam 👋
        </V2Text>
        <V2Text variant="body14Medium" color="muted" align="center">
          {`Meet your fellow travellers and ask ${host?.name ?? 'the host'} anything about the trip.`}
        </V2Text>
      </View>
    );
  } else {
    list = (
      <FlatList
        inverted
        data={rows}
        keyExtractor={(r) => r.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={chat.showTyping ? <View style={styles.typing}><TypingBubble /></View> : undefined}
        ItemSeparatorComponent={Gap}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item, index }) => {
          const older = rows[index + 1];
          const day = !older || dayKey(older.createdAt) !== dayKey(item.createdAt) ? messageDay(item.createdAt, chat.now) : null;
          return (
            <View style={styles.dayBlock}>
              {day ? (
                <View style={styles.dayChip}>
                  <V2Text variant="body12Bold" color="muted" accessibilityRole="header">
                    {day}
                  </V2Text>
                </View>
              ) : null}
              <Bubble item={item} />
            </View>
          );
        }}
      />
    );
  }

  return (
    <>
      {list}
      <View style={[styles.composer, { paddingBottom: insets.bottom + v2Space.stack }]}>
        <Composer
          onSend={chat.sendText}
          onPickPhoto={chat.sendPhoto}
          onVoiceNote={chat.sendVoiceNote}
          onTyping={chat.typing}
          disabled={!conversation.data}
          placeholder="Message the group"
        />
      </View>
    </>
  );
}

function Gap() {
  return <View style={styles.gap} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: v2Opacity.pressed },
  top: { paddingHorizontal: v2Space.screenX, paddingBottom: v2Space.stack, gap: v2Space.stack },
  header: { flexDirection: 'row', alignItems: 'center', gap: T.headGap },
  photo: { width: T.headPhoto, height: T.headPhoto, borderRadius: T.headPhotoRadius, overflow: 'hidden', backgroundColor: v2Colors.darkRaised },
  body: { paddingHorizontal: v2Space.screenX, paddingBottom: v2Space.stack, gap: v2Space.stack },
  countdown: { flexDirection: 'row', alignItems: 'center', gap: v2Space.cardGap, padding: T.sectionPadding, borderRadius: T.sectionRadius, backgroundColor: v2Colors.limeSoft },
  card: { gap: T.sectionGap, padding: T.sectionPadding, borderRadius: T.sectionRadius, backgroundColor: v2Colors.card },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  updateHead: { flexDirection: 'row', alignItems: 'center', gap: T.updateGap },
  tile: { width: T.updateTile, height: T.updateTile, borderRadius: T.updateTileRadius, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', backgroundColor: v2Colors.dark },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: T.bringGap },
  chip: { paddingHorizontal: T.bringX, paddingVertical: T.bringY, borderRadius: T.bringRadius },
  fakeComposer: { flexDirection: 'row', alignItems: 'center', gap: T.composerGap, marginHorizontal: v2Space.screenX, marginTop: v2Space.stack },
  fakeField: { flex: 1, height: T.composer, justifyContent: 'center', paddingHorizontal: v2Space.fieldX, borderRadius: T.composer / 2, backgroundColor: v2Colors.card },
  send: { width: T.composer, height: T.composer, borderRadius: v2Radii.round, alignItems: 'center', justifyContent: 'center', backgroundColor: v2Colors.lime },
  list: { paddingHorizontal: v2Space.screenX, paddingTop: v2Space.stack, paddingBottom: C.chatTop },
  gap: { height: C.messageGap },
  typing: { paddingTop: C.messageGap },
  dayBlock: { gap: C.messageGap },
  dayChip: { alignSelf: 'center', paddingHorizontal: S.dayX, paddingVertical: S.dayY, borderRadius: S.dayRadius, backgroundColor: v2Colors.card },
  state: { flex: 1, paddingHorizontal: v2Space.screenX, paddingTop: C.chatTop, gap: v2Space.cardGap },
  composer: { paddingHorizontal: v2Space.screenX, paddingTop: v2Space.stack },
});
