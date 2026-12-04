import { formatPrice, v2Colors, type TripDeparture, v2Opacity, v2Radii, v2Sizes, v2Space, v2Trips, withAlpha } from '@moment/shared';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { ScreenStatusBar } from '@/lib/status-bar';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/ui/icon';
import { AvatarStack, BackButton, BottomSheet, EmptyState, Pill, ProgressBar, RadioRow, StickyActionBar, V2Text } from '@/components/v2';
import { useGuestGate } from '@/features/auth/guest-gate';
import { useBucketSheets } from '@/features/bucket-list/bucket-sheets';
import { useListing } from '@/features/booking/queries';
import { seatsText, ratingText } from '@/features/discovery/labels';
import { Skeleton } from '@/features/home/components/skeleton';
import { GroupPickerSheet } from '@/features/trips/components/group-picker-sheet';
import { Itinerary } from '@/features/trips/components/itinerary';
import { CANCELLATION_COPY, goingLine, hostLine, initials, isFillingFast, seatsBookedLine, tripDates, tripHeadline } from '@/features/trips/labels';
import { useMyTrips, useTripDepartures } from '@/features/trips/queries';
import { api } from '@/lib/api';

const T = v2Trips;

/**
 * Tour detail (2011:2582, full scroll 2011:2435): the trip's cover with
 * "Group trip" and seats left, dates, group size and where it leaves from,
 * seats booked with who's going, the host, the itinerary by day, what's
 * included, "Plan it with your group", cancellation, and "Book seats".
 * `slot` opens a given departure; otherwise the next one with seats.
 */
export default function TourDetailScreen() {
  const { id, slot } = useLocalSearchParams<{ id: string; slot?: string }>();
  const insets = useSafeAreaInsets();
  const { requireAccount } = useGuestGate();
  const bucket = useBucketSheets();
  const listing = useListing(id);
  const departures = useTripDepartures(id);
  const mine = useMyTrips();
  const [picked, setPicked] = useState<string | null>(slot ?? null);
  const [sheet, setSheet] = useState<'dates' | 'plan' | null>(null);

  const l = listing.data;
  const list = departures.data?.departures ?? [];
  const open = list.filter((d) => d.bookable && d.seats_left > 0);
  const dep = list.find((d) => d.id === picked) ?? open[0] ?? list[0] ?? null;
  const myTrip = dep ? (mine.data ?? []).find((t) => t.slot_id === dep.id) : undefined;

  const refresh = () => {
    void listing.refetch();
    void departures.refetch();
    void mine.refetch();
  };

  if (!l || !departures.data) {
    const failed = listing.isError || departures.isError;
    return (
      <View style={styles.screen}>
        <ScreenStatusBar style="dark" />
        <View style={[styles.loading, { paddingTop: insets.top + v2Space.headerTop }]}>
          <BackButton />
          {failed ? (
            <EmptyState
              title="Couldn’t load this trip"
              body={listing.error?.message === 'Listing not found' ? 'This trip is no longer listed.' : 'Check your connection and try again.'}
              action={{ label: 'Try again', onPress: refresh }}
            />
          ) : (
            <>
              <Skeleton width="100%" height={T.cover / 2} radius={T.sectionRadius} tone="white" />
              <Skeleton width="100%" height={T.cover / 3} radius={T.sectionRadius} tone="white" />
            </>
          )}
        </View>
      </View>
    );
  }

  const photo = api.media.url([...l.media].sort((a, b) => a.sort_order - b.sort_order)[0]?.url ?? null);
  const rating = ratingText(l.rating_avg);
  const price = formatPrice(l.price_amount, { currency: l.currency });
  const dates = dep ? tripDates(dep.starts_at, dep.ends_at) : null;
  const headline = tripHeadline(l.title, dep?.starts_at ?? null, dep?.ends_at ?? null);
  const host = l.business;
  const soldOut = !dep || dep.seats_left === 0 || !dep.bookable;

  const book = () => {
    if (!dep) return;
    if (myTrip) {
      router.push({ pathname: '/trip-group/[id]', params: { id: myTrip.group_id } });
      return;
    }
    requireAccount('book', () => router.push({ pathname: '/trip/[id]/book', params: { id: l.id, slot: dep.id } }));
  };

  const share = () =>
    void Share.share({
      message: `${headline} with ${host.name}${dates ? `, ${dates}` : ''}. ${price} per person on Moment.`,
    });

  return (
    <View style={styles.screen}>
      <ScreenStatusBar style="light" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + v2Sizes.stickyBarSpace + v2Space.stack }}
        refreshControl={<RefreshControl refreshing={departures.isRefetching} onRefresh={refresh} tintColor={v2Colors.card} />}
      >
        <View style={styles.cover}>
          {photo ? <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} accessibilityLabel={l.title} /> : null}
          <LinearGradient
            pointerEvents="none"
            colors={T.coverScrim.alphas.map((a) => withAlpha(v2Colors.dark, a)) as [string, string, string]}
            locations={[...T.coverScrim.locations]}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.coverText}>
            <View style={styles.pills}>
              <Pill label="Group trip" variant="lime" style={styles.coverPill} />
              {dep ? <Pill label={dep.seats_left > 0 ? seatsText(dep.seats_left) : 'Full'} variant="card" style={styles.coverPill} /> : null}
            </View>
            <V2Text variant="h2" color="textOnDark" style={styles.title} accessibilityRole="header">
              {headline}
            </V2Text>
            <View style={styles.by}>
              <V2Text variant="body14Bold" color="textOnDark" numberOfLines={1} style={styles.shrink}>
                {`by ${host.name}`}
              </V2Text>
              {rating ? (
                <>
                  <Icon name="v2-star-solid" size={T.byStar} v2Color="lime" />
                  <V2Text variant="body14Bold" color="textOnDark">
                    {`${rating} (${l.rating_count})`}
                  </V2Text>
                </>
              ) : null}
            </View>
          </View>
        </View>

        <View style={styles.content}>
          <View style={styles.facts}>
            <Fact
              label="Dates"
              value={dates ?? 'No dates yet'}
              onPress={list.length > 1 ? () => setSheet('dates') : undefined}
              hint={list.length > 1 ? 'Shows other dates' : undefined}
            />
            <Fact label="Group" value={dep ? `Up to ${dep.capacity}` : `Up to ${l.max_guests}`} />
            <Fact label="Leaves from" value={l.city} />
          </View>

          {dep ? <SeatsCard dep={dep} /> : null}

          <View style={styles.section}>
            <View style={styles.hostRow}>
              <Pressable
                onPress={() => router.push({ pathname: '/business/[slug]', params: { slug: host.slug } })}
                accessibilityRole="button"
                accessibilityLabel={`${host.name}, ${hostLine(host, departures.data.trips_run)}. Opens their page`}
                style={({ pressed }) => [styles.hostWho, pressed && styles.pressed]}
              >
                <View style={styles.hostTile}>
                  {host.logo_url ? (
                    <Image source={{ uri: api.media.url(host.logo_url) ?? undefined }} style={StyleSheet.absoluteFill} contentFit="cover" />
                  ) : (
                    <V2Text variant="body15Bold" color="lime">
                      {initials(host.name)}
                    </V2Text>
                  )}
                </View>
                <View style={styles.flex}>
                  <V2Text variant="body16Bold" color="dark" numberOfLines={1}>
                    {host.name}
                  </V2Text>
                  <View style={styles.hostLine}>
                    <View style={styles.hostDot} />
                    <V2Text variant="body12Medium" color="muted" numberOfLines={1} style={styles.shrink}>
                      {hostLine(host, departures.data.trips_run)}
                    </V2Text>
                  </View>
                </View>
              </Pressable>
              <Pressable
                onPress={() => requireAccount('message', () => router.push({ pathname: '/chat/[businessId]', params: { businessId: host.id } }))}
                accessibilityRole="button"
                accessibilityLabel={`Message ${host.name}`}
                hitSlop={6}
                style={({ pressed }) => [styles.chat, pressed && styles.pressed]}
              >
                <Icon name="v2-chat" size={T.chatIcon} v2Color="dark" />
              </Pressable>
            </View>
          </View>

          {l.itinerary.length ? (
            <View style={styles.section}>
              <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
                Itinerary
              </V2Text>
              <Itinerary steps={l.itinerary} />
            </View>
          ) : null}

          {l.includes.length ? (
            <View style={styles.section}>
              <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
                What’s included
              </V2Text>
              <View style={styles.wrap}>
                {l.includes.map((x) => (
                  <Pill key={x} label={x} variant="limeSoft" style={styles.coverPill} />
                ))}
              </View>
            </View>
          ) : null}

          <View style={styles.section}>
            <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
              Plan it with your group
            </V2Text>
            <V2Text variant="body14Medium" color="muted">
              Add this trip to a group plan so your friends can vote and split the cost.
            </V2Text>
            <Pressable
              onPress={() => requireAccount('join', () => setSheet('plan'))}
              accessibilityRole="button"
              style={({ pressed }) => [styles.planButton, pressed && styles.pressed]}
            >
              <V2Text variant="body14Bold" color="dark">
                Add to a group plan
              </V2Text>
            </Pressable>
          </View>

          <View style={styles.section}>
            <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
              Cancellation
            </V2Text>
            <V2Text variant="body14Medium" color="muted">
              {CANCELLATION_COPY[l.cancellation_policy]}
            </V2Text>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.top, { top: insets.top + v2Space.headerTop }]} pointerEvents="box-none">
        <BackButton />
        <View style={styles.topRight}>
          <Pressable onPress={share} accessibilityRole="button" accessibilityLabel="Share" style={({ pressed }) => [styles.circle, pressed && styles.pressed]}>
            <Icon name="v2-share" size={T.topIcon} v2Color="dark" />
          </Pressable>
          <Pressable
            onPress={() => bucket.openForListing(l.id, { name: l.title, subtitle: [host.name, dates].filter(Boolean).join(' · '), image: photo })}
            accessibilityRole="button"
            accessibilityLabel="Save"
            style={({ pressed }) => [styles.circle, pressed && styles.pressed]}
          >
            <Icon name="v2-heart" size={T.topIcon} v2Color="dark" />
          </Pressable>
        </View>
      </View>

      <StickyActionBar
        action={{ label: myTrip ? 'Open trip group' : soldOut ? 'Sold out' : 'Book seats', onPress: book, disabled: !myTrip && soldOut }}
      >
        <V2Text variant="body16Bold" color="textOnDark" numberOfLines={1}>
          {myTrip ? 'You’re going' : price}
        </V2Text>
        <V2Text variant="body12Medium" color="mutedOnDark" numberOfLines={1}>
          {myTrip ? (dates ?? '') : l.price_unit === 'per_person' ? 'per person' : 'per group'}
        </V2Text>
      </StickyActionBar>

      <BottomSheet visible={sheet === 'dates'} onRequestClose={() => setSheet(null)} title="Pick your dates" subtitle={`${l.title} leaves every week`}>
        <View style={styles.rows}>
          {list.map((d) => (
            <RadioRow
              key={d.id}
              title={tripDates(d.starts_at, d.ends_at)}
              subtitle={!d.bookable ? 'Bookings closed' : d.seats_left > 0 ? seatsText(d.seats_left) : 'Full'}
              selected={d.id === dep?.id}
              onPress={() => {
                setPicked(d.id);
                setSheet(null);
              }}
            />
          ))}
        </View>
      </BottomSheet>

      <GroupPickerSheet
        visible={sheet === 'plan'}
        title="Add to a group plan"
        subtitle="Your group can vote on it and split the cost."
        action="Start a plan"
        selectedId={null}
        onClose={() => setSheet(null)}
        onPick={(row) => {
          setSheet(null);
          router.push({
            pathname: '/group/[id]/plan-new',
            params: { id: row.group.id, listingId: l.id, ...(dep ? { start: dep.starts_at, end: dep.ends_at } : null) },
          });
        }}
      />
    </View>
  );
}

function Fact({ label, value, onPress, hint }: { label: string; value: string; onPress?: () => void; hint?: string }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${label}, ${value}`}
      accessibilityHint={hint}
      style={({ pressed }) => [styles.fact, pressed && styles.pressed]}
    >
      <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
        {label}
      </V2Text>
      <V2Text variant="body14Bold" color="dark" numberOfLines={1}>
        {value}
      </V2Text>
    </Pressable>
  );
}

/** "12 of 20 seats booked" with "Filling fast", the bar, and who's going (2011:2636). */
function SeatsCard({ dep }: { dep: TripDeparture }) {
  const going = goingLine(
    dep.travellers.map((t) => t.first_name),
    dep.seats_booked,
  );
  const people = dep.travellers.map((t, i) => {
    const url = api.media.url(t.avatar_url);
    return { id: `${i}-${t.first_name}`, name: t.first_name, photo: url ? { uri: url } : null };
  });
  return (
    <View style={styles.seats}>
      <View style={styles.seatsHead}>
        <V2Text variant="body16Bold" color="textOnDark">
          {seatsBookedLine(dep.seats_booked, dep.capacity)}
        </V2Text>
        {isFillingFast(dep.seats_booked, dep.capacity) ? <Pill label="Filling fast" variant="lime" style={styles.coverPill} /> : null}
      </View>
      <ProgressBar value={dep.capacity ? dep.seats_booked / dep.capacity : 0} tone="onDark" accessibilityLabel={seatsBookedLine(dep.seats_booked, dep.capacity)} />
      {going ? (
        <View style={styles.going}>
          {people.length ? <AvatarStack people={people} max={5} size="md" on="dark" /> : null}
          <V2Text variant="body12Medium" color="mutedOnDark" style={styles.shrink}>
            {going}
          </V2Text>
        </View>
      ) : (
        <V2Text variant="body12Medium" color="mutedOnDark">
          Be the first to book this departure.
        </V2Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  loading: { paddingHorizontal: v2Space.screenX, gap: v2Space.stack },
  flex: { flex: 1 },
  shrink: { flexShrink: 1 },
  pressed: { opacity: v2Opacity.pressed },
  cover: { height: T.cover, backgroundColor: v2Colors.darkRaised, justifyContent: 'flex-end' },
  coverText: { paddingHorizontal: v2Space.screenX, paddingBottom: T.coverBottom, gap: T.coverGap },
  pills: { flexDirection: 'row', gap: T.byGap },
  coverPill: { paddingVertical: T.coverPillY },
  title: { maxWidth: T.coverTitleWidth },
  by: { flexDirection: 'row', alignItems: 'center', gap: T.byGap },
  top: { position: 'absolute', left: v2Space.screenX, right: v2Space.screenX, flexDirection: 'row', justifyContent: 'space-between' },
  topRight: { flexDirection: 'row', gap: T.topButtonsGap },
  circle: {
    width: v2Sizes.backButton,
    height: v2Sizes.backButton,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { paddingHorizontal: v2Space.screenX, paddingTop: T.contentTop, gap: v2Space.stack },
  facts: { flexDirection: 'row', gap: T.factsGap },
  fact: { flex: 1, gap: v2Space.lineGap, padding: T.factPadding, borderRadius: T.factRadius, backgroundColor: v2Colors.card },
  seats: { gap: T.sectionGap, padding: T.sectionPadding, borderRadius: T.sectionRadius, backgroundColor: v2Colors.dark },
  seatsHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: T.sectionGap },
  going: { flexDirection: 'row', alignItems: 'center', gap: T.facesGap },
  section: { gap: T.sectionGap, padding: T.sectionPadding, borderRadius: T.sectionRadius, backgroundColor: v2Colors.card },
  hostRow: { flexDirection: 'row', alignItems: 'center', gap: T.sectionGap },
  hostWho: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: T.sectionGap },
  hostTile: { width: T.hostTile, height: T.hostTile, borderRadius: T.hostTileRadius, overflow: 'hidden', backgroundColor: v2Colors.dark, alignItems: 'center', justifyContent: 'center' },
  hostLine: { flexDirection: 'row', alignItems: 'center', gap: T.hostDotGap },
  hostDot: { width: T.hostDot, height: T.hostDot, borderRadius: T.hostDot / 2, backgroundColor: v2Colors.lime },
  chat: { width: T.chatButton, height: T.chatButton, borderRadius: v2Radii.round, backgroundColor: v2Colors.bg, alignItems: 'center', justifyContent: 'center' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: T.factsGap },
  planButton: { alignSelf: 'flex-start', paddingHorizontal: T.planButtonX, paddingVertical: T.planButtonY, borderRadius: T.planButtonRadius, backgroundColor: v2Colors.bg },
  rows: { gap: v2Space.cardGap },
});
