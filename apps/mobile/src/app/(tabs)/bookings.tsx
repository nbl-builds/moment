import { v2Bookings, v2Colors, v2Home, v2Opacity, v2Radii, v2Space } from '@moment/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState, SegmentedControl, V2Text } from '@/components/v2';
import { useLoginSheet } from '@/features/auth/login-sheet-provider';
import { useSession } from '@/features/auth/use-session';
import { BookingRow } from '@/features/bookings/components/booking-row';
import { CartButton } from '@/features/bookings/components/cart-button';
import { BookingsEmptyArt } from '@/features/bookings/components/empty-art';
import { FilterSheet } from '@/features/bookings/components/filter-sheet';
import { NextBookingCard } from '@/features/bookings/components/next-booking-card';
import { filterLabel, matchesFilter, SEGMENTS, segmentOf, type BookingsFilter, type BookingsSegment } from '@/features/bookings/labels';
import { useActiveBookings, useBookingHistory, useUnread, type BookingRow as Booking } from '@/features/bookings/queries';
import { useServiceCarts } from '@/features/business/cart';
import { Skeleton } from '@/features/home/components/skeleton';

const B = v2Bookings;

const LIST_TITLE: Record<BookingsSegment, string> = { upcoming: 'Later', past: 'Past bookings', cancelled: 'Cancelled bookings' };

/**
 * Bookings tab (1995:3182, empty 1995:3300, filter 1995:3393): Upcoming, Past
 * and Cancelled. Upcoming leads with the next booking as a photo card, then
 * "Later". Each tab can be filtered by kind of provider or the last (next)
 * 30 days. The cart sits in the header. Replaces the old All bookings screen.
 */
export default function BookingsTab() {
  const insets = useSafeAreaInsets();
  const session = useSession();
  const { openLoginSheet } = useLoginSheet();
  const active = useActiveBookings();
  const history = useBookingHistory();
  const unread = useUnread();
  const carts = useServiceCarts();
  const [segment, setSegment] = useState<BookingsSegment>('upcoming');
  const [filter, setFilter] = useState<BookingsFilter>('all');
  const [filterOpen, setFilterOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const source = segment === 'upcoming' ? active : history;
  const all = (source.data ?? []).filter((b) => segmentOf(b, now) === segment);
  const shown = all.filter((b) => matchesFilter(b, filter, now));
  const hero = segment === 'upcoming' ? shown[0] : undefined;
  const list = hero ? shown.slice(1) : shown;

  const refresh = () => {
    setNow(Date.now());
    void active.refetch();
    void history.refetch();
    void unread.refetch();
  };
  const open = (b: Booking) => router.push({ pathname: '/reservation/[id]', params: { id: b.id } });
  const hasUnread = (b: Booking) => (unread.byBusiness.get(b.business.id) ?? 0) > 0;
  const findSomething = { label: 'Find something to book', onPress: () => router.navigate('/home') };

  let body;
  if (session === null) {
    body = (
      <EmptyState
        art={<BookingsEmptyArt />}
        title="Log in to see your bookings"
        body="Your appointments, trips and messages from providers show up here."
        action={{ label: 'Log in', onPress: () => openLoginSheet() }}
      />
    );
  } else if (session === undefined || source.isPending) {
    body = (
      <View style={styles.content}>
        {segment === 'upcoming' ? <Skeleton width="100%" height={B.heroHeight} radius={v2Radii.photo} /> : null}
        {[0, 1].map((i) => (
          <Skeleton key={i} width="100%" height={v2Home.rowPhoto + v2Home.rowPadding * 2} radius={v2Home.rowRadius} />
        ))}
      </View>
    );
  } else if (source.isError) {
    body = <EmptyState title="Couldn’t load your bookings" body="Check your connection and try again." action={{ label: 'Try again', onPress: refresh }} />;
  } else if (all.length === 0) {
    body =
      segment === 'upcoming' ? (
        <EmptyState
          art={<BookingsEmptyArt />}
          title="No bookings yet"
          body="When you book a shop, a solo pro or a group trip, it shows up here."
          action={findSomething}
        />
      ) : segment === 'past' ? (
        <EmptyState title="No past bookings" body="Bookings you’ve been to show up here, ready to book again or review." action={findSomething} />
      ) : (
        <EmptyState title="Nothing cancelled" body="Bookings you or a provider cancel show up here." />
      );
  } else {
    body = (
      <View style={styles.content}>
        {hero ? <NextBookingCard booking={hero} now={now} unread={hasUnread(hero)} onPress={() => open(hero)} /> : null}
        {list.length > 0 || filter !== 'all' || !hero ? (
          <View style={styles.listHeader}>
            <V2Text variant="h4" color="dark" accessibilityRole="header">
              {LIST_TITLE[segment]}
            </V2Text>
            <Pressable
              onPress={() => setFilterOpen(true)}
              accessibilityRole="button"
              accessibilityLabel={filter === 'all' ? 'Filter' : `Filter: ${filterLabel(segment, filter)}`}
              style={({ pressed }) => [styles.chip, filter !== 'all' && styles.chipOn, pressed && styles.pressed]}
            >
              <V2Text variant="body12Bold" color={filter === 'all' ? 'dark' : 'lime'}>
                {filter === 'all' ? 'Filter' : filterLabel(segment, filter)}
              </V2Text>
            </Pressable>
          </View>
        ) : null}
        {list.map((b) => (
          <BookingRow key={b.id} booking={b} unread={hasUnread(b)} onPress={() => open(b)} />
        ))}
        {shown.length === 0 ? (
          <EmptyState title="No bookings match" body="Try another filter." action={{ label: 'Show all bookings', onPress: () => setFilter('all') }} />
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + B.headerTop, paddingBottom: v2Space.screenBottom, paddingHorizontal: v2Space.screenX }}
        refreshControl={session ? <RefreshControl refreshing={source.isRefetching} onRefresh={refresh} /> : undefined}
      >
        <View style={styles.header}>
          <View style={styles.flex}>
            <V2Text variant="h2" color="dark" accessibilityRole="header">
              Bookings
            </V2Text>
            <V2Text variant="body14Medium" color="muted">
              Your appointments and trips
            </V2Text>
          </View>
          <CartButton count={carts.size} />
        </View>
        <SegmentedControl
          options={SEGMENTS}
          value={segment}
          onChange={(s) => {
            setSegment(s);
            setNow(Date.now());
          }}
          style={styles.tabs}
        />
        {body}
      </ScrollView>
      <FilterSheet
        visible={filterOpen}
        segment={segment}
        value={filter}
        onApply={(f) => {
          setFilter(f);
          setFilterOpen(false);
        }}
        onClose={() => setFilterOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: v2Bookings.gap },
  tabs: { marginTop: B.headerToTabs, marginBottom: B.tabsToContent },
  content: { gap: B.gap },
  listHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chip: { paddingHorizontal: B.chipX, paddingVertical: B.chipY, borderRadius: B.chipRadius, backgroundColor: v2Colors.card },
  chipOn: { backgroundColor: v2Colors.dark },
  pressed: { opacity: v2Opacity.pressed },
});
