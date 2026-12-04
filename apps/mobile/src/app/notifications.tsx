import { toLocalDate, v2Colors, v2Notifications as N, v2Opacity, v2Radii, v2Space, type V2ColorToken } from '@moment/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { Icon, type IconName } from '@/components/ui';
import { BackButton, EmptyState, PageTitle, V2Text } from '@/components/v2';
import { useSession } from '@/features/auth/use-session';
import { profileKeys, useNotifications } from '@/features/profile/queries';
import { api } from '@/lib/api';

type Row = NonNullable<ReturnType<typeof useNotifications>['data']>[number];
interface Target {
  screen?: string;
  booking_id?: string | null;
  group_id?: string;
  business_id?: string;
}
type Filter = 'all' | 'bookings' | 'groups' | 'payments';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'bookings', label: 'Bookings' },
  { value: 'groups', label: 'Groups' },
  { value: 'payments', label: 'Payments' },
];

function filterOf(type: string): Filter | null {
  if (type.startsWith('booking_') || type === 'review_reply') return 'bookings';
  if (type.startsWith('group_')) return 'groups';
  if (type === 'payment_received' || type === 'refund') return 'payments';
  return null;
}

/** Where a notification leads. Unknown screens just mark it read. */
function hrefFor(data: Target): Href | null {
  if (data.booking_id) return { pathname: '/reservation/[id]', params: { id: data.booking_id } };
  switch (data.screen) {
    case 'wallet':
      return '/wallet';
    case 'offers':
      return '/offers';
    case 'group':
      return data.group_id ? { pathname: '/group/[id]', params: { id: data.group_id } } : '/groups';
    case 'group_vote':
      return data.group_id ? { pathname: '/group/[id]/suggestions', params: { id: data.group_id } } : '/groups';
    case 'chat':
      return data.business_id ? { pathname: '/chat/[businessId]', params: { businessId: data.business_id } } : '/bookings';
    default:
      return null;
  }
}

/** Tiles for notifications without a business logo. */
const TILE: Record<string, { icon?: IconName; label?: string; fill: V2ColorToken }> = {
  payment_received: { label: 'Rs', fill: 'dark' },
  refund: { label: 'Rs', fill: 'dark' },
  offer: { icon: 'v2-apps', fill: 'limeSoft' },
  group_invite: { icon: 'v2-users', fill: 'limeSoft' },
  group_vote: { icon: 'v2-users', fill: 'limeSoft' },
  new_message: { icon: 'v2-chat', fill: 'bg' },
  review_reply: { icon: 'v2-star', fill: 'bg' },
};

const MINUTE = 60 * 1000;
/** "2m", "1h" today; "Mon" this week; "24 Jan" before. */
function timeLabel(iso: string, now: number): string {
  const t = Date.parse(iso);
  const diff = Math.max(0, now - t);
  if (toLocalDate(iso) === toLocalDate(new Date(now).toISOString())) {
    if (diff < MINUTE) return 'now';
    if (diff < 60 * MINUTE) return `${Math.floor(diff / MINUTE)}m`;
    return `${Math.floor(diff / (60 * MINUTE))}h`;
  }
  const date = new Date(t);
  if (diff < 6 * 24 * 60 * MINUTE) return date.toLocaleDateString('en-GB', { weekday: 'short' });
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

type Item = { kind: 'header'; title: string } | { kind: 'row'; row: Row };

/**
 * Notifications (2014:2703): filter chips, Today and Earlier, unread cards are
 * white with an orange dot (read ones grey). Tapping one marks it read and
 * opens what it is about; Mark all read clears the rest.
 */
export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const userId = useSession()?.user.id;
  const client = useQueryClient();
  const list = useNotifications();
  const [filter, setFilter] = useState<Filter>('all');
  const [now] = useState(() => Date.now());

  const bookingIds = (list.data ?? []).map((n) => (n.data as Target).booking_id).filter((id): id is string => Boolean(id));
  const businesses = useQuery({
    queryKey: ['notification-businesses', userId, bookingIds.join(',')],
    queryFn: () => api.account.notifications.bookingBusinesses([...new Set(bookingIds)]),
    enabled: bookingIds.length > 0,
    staleTime: 10 * 60 * 1000,
  });

  const refresh = () =>
    Promise.all([client.invalidateQueries({ queryKey: profileKeys.notifications(userId) }), client.invalidateQueries({ queryKey: profileKeys.unread(userId) })]);

  const open = (n: Row) => {
    if (!n.read_at) void api.account.notifications.markRead([n.id]).then(refresh).catch(() => undefined);
    const href = hrefFor(n.data as Target);
    if (href) router.push(href);
  };

  const unread = (list.data ?? []).filter((n) => !n.read_at).length;
  const markAll = () => {
    void api.account.notifications
      .markAllRead()
      .then(refresh)
      .catch(() => showToast('Couldn’t mark them read. Try again.'));
  };

  const rows = (list.data ?? []).filter((n) => filter === 'all' || filterOf(n.type) === filter);
  const today = toLocalDate(new Date(now).toISOString());
  const items: Item[] = [];
  const todays = rows.filter((n) => toLocalDate(n.created_at) === today);
  const earlier = rows.filter((n) => toLocalDate(n.created_at) !== today);
  if (todays.length) items.push({ kind: 'header', title: 'Today' }, ...todays.map((row) => ({ kind: 'row' as const, row })));
  if (earlier.length) items.push({ kind: 'header', title: 'Earlier' }, ...earlier.map((row) => ({ kind: 'row' as const, row })));

  const header = (
    <>
      <View style={styles.header}>
        <BackButton />
        {unread ? (
          <Pressable onPress={markAll} hitSlop={10} accessibilityRole="button">
            <V2Text variant="body14Bold" color="dark">
              Mark all read
            </V2Text>
          </Pressable>
        ) : null}
      </View>
      <PageTitle title="Notifications" />
      <View style={styles.chips} accessibilityRole="tablist">
        {FILTERS.map((f) => {
          const on = f.value === filter;
          return (
            <Pressable
              key={f.value}
              onPress={() => setFilter(f.value)}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [styles.chip, { backgroundColor: on ? v2Colors.dark : v2Colors.card }, pressed && styles.pressed]}
            >
              <V2Text variant="body12Bold" color={on ? 'lime' : 'dark'}>
                {f.label}
              </V2Text>
            </Pressable>
          );
        })}
      </View>
    </>
  );

  let empty = null;
  if (list.isPending) empty = <ActivityIndicator color={v2Colors.dark} />;
  else if (list.isError)
    empty = <EmptyState title="Couldn’t load notifications" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void list.refetch() }} />;
  else
    empty = (
      <EmptyState
        title={filter === 'all' ? 'No notifications yet' : `No ${FILTERS.find((f) => f.value === filter)?.label.toLowerCase()} updates`}
        body="Booking updates, group votes, payments and offers show up here."
      />
    );

  return (
    <View style={styles.screen}>
      <FlatList
        data={items}
        keyExtractor={(i) => (i.kind === 'header' ? i.title : i.row.id)}
        ListHeaderComponent={header}
        ListEmptyComponent={empty}
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: insets.bottom + v2Space.screenBottom, gap: N.cardGap }}
        refreshControl={<RefreshControl refreshing={list.isRefetching} onRefresh={() => void list.refetch()} tintColor={v2Colors.dark} />}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          if (item.kind === 'header') {
            return (
              <V2Text variant="body14Bold" color="muted" accessibilityRole="header">
                {item.title}
              </V2Text>
            );
          }
          const n = item.row;
          const data = n.data as Target;
          const business = data.booking_id ? businesses.data?.[data.booking_id] : undefined;
          const logo = api.media.url(business?.logo_url ?? null);
          const tile = TILE[n.type] ?? { icon: 'v2-calendar' as IconName, fill: 'bg' as V2ColorToken };
          const isUnread = !n.read_at;
          return (
            <Pressable
              onPress={() => open(n)}
              accessibilityRole="button"
              accessibilityLabel={`${isUnread ? 'Unread. ' : ''}${n.title}. ${n.body ?? ''}`}
              style={({ pressed }) => [styles.card, isUnread ? styles.unread : styles.read, pressed && styles.pressed]}
            >
              {logo ? (
                <Image source={logo} style={styles.tile} contentFit="cover" />
              ) : (
                <View style={[styles.tile, { backgroundColor: v2Colors[tile.fill] }]}>
                  {tile.label ? (
                    <V2Text variant="body14Bold" color="lime">
                      {tile.label}
                    </V2Text>
                  ) : (
                    <Icon name={tile.icon ?? 'v2-calendar'} size={N.tile / 2} v2Color="dark" />
                  )}
                </View>
              )}
              <View style={styles.text}>
                <V2Text variant="body14Bold" color="dark">
                  {n.title}
                </V2Text>
                {n.body ? (
                  <V2Text variant="body12Medium" color="muted">
                    {n.body}
                  </V2Text>
                ) : null}
                {data.screen === 'group_vote' ? (
                  <View style={styles.action}>
                    <V2Text variant="body12Bold" color="dark">
                      Vote now
                    </V2Text>
                  </View>
                ) : null}
              </View>
              <View style={styles.meta}>
                <V2Text variant="body12Medium" color="muted">
                  {timeLabel(n.created_at, now)}
                </V2Text>
                {isUnread ? <View style={styles.dot} /> : null}
              </View>
            </Pressable>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  pressed: { opacity: v2Opacity.pressed },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: N.chipGap },
  chip: { paddingHorizontal: N.chipX, paddingVertical: N.chipY, borderRadius: v2Radii.pill },
  card: { flexDirection: 'row', alignItems: 'flex-start', gap: N.cardGap, padding: N.cardPadding, borderRadius: N.cardRadius },
  unread: { backgroundColor: v2Colors.card },
  read: { backgroundColor: v2Colors.bg, borderWidth: N.readBorder, borderColor: v2Colors.socialBorder },
  tile: { width: N.tile, height: N.tile, borderRadius: N.tileRadius, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  text: { flex: 1, gap: N.textGap, alignItems: 'flex-start' },
  action: { paddingHorizontal: N.actionX, paddingVertical: N.actionY, borderRadius: N.actionRadius, backgroundColor: v2Colors.lime },
  meta: { alignItems: 'flex-end', gap: N.metaGap },
  dot: { width: N.dot, height: N.dot, borderRadius: v2Radii.round, backgroundColor: v2Colors.orange },
});
