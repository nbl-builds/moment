import {
  CANCELLATION_POLICIES,
  formatDistanceKm,
  formatPrice,
  priceBreakdown,
  refundNote,
  toLocalDate,
  v2Bookings,
  v2Colors,
  v2Listing,
  v2Opacity,
  v2Radii,
  v2Sizes,
  v2Space,
  type CancellationPolicyKey,
  type V2ColorToken,
} from '@moment/shared';
import { useQueryClient } from '@tanstack/react-query';
import { createEventInCalendarAsync } from 'expo-calendar/legacy';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { Icon } from '@/components/ui/icon';
import type { IconName } from '@/components/ui/icons';
import { BackButton, Button, Card, DarkCard, EmptyState, PageTitle, UnreadDot, V2Text } from '@/components/v2';
import { DateSheet } from '@/features/booking/components/date-sheet';
import { TimeSheet, type StaffInfo } from '@/features/booking/components/time-sheet';
import type { ChainedVisit } from '@/features/booking/chain';
import { clock, shortDay } from '@/features/booking/format';
import { isTrip } from '@/features/bookings/labels';
import { rescheduleBooking, rescheduledTime } from '@/features/bookings/mock';
import { bookingsKeys, useBooking, useUnread, type BookingDetail } from '@/features/bookings/queries';
import { isActive } from '@/features/bookings/status';
import { useSession } from '@/features/auth/use-session';
import { useBusiness, useBusinessLocation } from '@/features/business/queries';
import { api } from '@/lib/api';

const B = v2Bookings;

/**
 * Booking details (1996:3527, full scroll 1996:3401): status banner, the dark
 * ticket, where to go (or where the pro comes), Message / Call / Add to
 * calendar, what was booked, payment, cancellation, Reschedule and Cancel,
 * and support. Completed bookings offer Write a review and Book again.
 */
export default function BookingDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const session = useSession();
  const booking = useBooking(id);

  let body;
  if (session === null) body = <EmptyState title="Log in to see this booking" body="Your bookings are saved to your account." />;
  else if (session === undefined || booking.isPending) body = <ActivityIndicator color={v2Colors.dark} style={styles.loading} />;
  else if (booking.isError || !booking.data) {
    body = (
      <EmptyState
        title="Couldn’t load this booking"
        body="Check your connection and try again."
        action={{ label: 'Try again', onPress: () => void booking.refetch() }}
      />
    );
  }
  if (body) {
    return (
      <View style={[styles.screen, styles.pad, { paddingTop: insets.top + v2Space.headerTop }]}>
        <BackButton />
        <PageTitle title="Booking details" />
        {body}
      </View>
    );
  }
  return <Details booking={booking.data!} refreshing={booking.isRefetching} onRefresh={() => void booking.refetch()} />;
}

function Details({ booking: b, refreshing, onRefresh }: { booking: BookingDetail; refreshing: boolean; onRefresh: () => void }) {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const unread = useUnread();
  const location = useBusinessLocation(b.business.id);
  const business = useBusiness(b.business.id);
  const [cancelling, setCancelling] = useState(false);
  const [adding, setAdding] = useState(false);
  const [sheet, setSheet] = useState<'date' | 'time' | null>(null);
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  // Reschedule is mocked (features/bookings/mock.ts): show the moved time for this session.
  const [moved, setMoved] = useState(() => rescheduledTime(b.id));
  const [now] = useState(() => Date.now());

  const startsAt = moved?.startsAt ?? b.starts_at;
  const endsAt = moved?.endsAt ?? b.ends_at;
  const policy = b.listing.cancellation_policy as CancellationPolicyKey;
  const hasUnread = (unread.byBusiness.get(b.business.id) ?? 0) > 0;
  const upcoming = isActive(b.status) && new Date(startsAt).getTime() > now;
  const canReschedule = upcoming && b.status === 'confirmed' && b.listing.booking_mode === 'appointment';
  const reviewed = (Array.isArray(b.review) ? b.review.length : b.review ? 1 : 0) > 0;
  const payment = b.payments?.[0];
  const prices = priceBreakdown(b.subtotal_amount, b.discount_amount);
  const coupon = b.discount_amount - b.offer_discount_amount;
  const home = Boolean(b.visit_address);
  const address = [b.location?.address_line1, b.location?.area, b.location?.city].filter(Boolean).join(', ');
  const staff = new Map<string, StaffInfo>((business.data?.staff ?? []).map((s) => [s.id, { name: s.display_name, avatarUrl: s.avatar_url }]));
  const providerWord = isTrip(b) ? 'organiser' : b.business.provider_type === 'solo_pro' ? 'pro' : 'shop';

  const openChat = () => router.push({ pathname: '/chat/[businessId]', params: { businessId: b.business.id, bookingId: b.id } });

  const call = () => {
    const phone = b.business.phone ?? business.data?.phone;
    if (!phone) return Alert.alert('No phone number', `${b.business.name} hasn’t added a phone number. Send them a message instead.`);
    Linking.openURL(`tel:${phone}`).catch(() => Alert.alert('Couldn’t start a call', phone));
  };

  const openMaps = () => {
    const label = encodeURIComponent(b.business.name);
    const p = location.point;
    const url = p
      ? Platform.OS === 'ios'
        ? `maps:0,0?q=${label}@${p.lat},${p.lng}`
        : `geo:0,0?q=${p.lat},${p.lng}(${label})`
      : Platform.OS === 'ios'
        ? `maps:0,0?q=${encodeURIComponent(address)}`
        : `geo:0,0?q=${encodeURIComponent(address)}`;
    Linking.openURL(url).catch(() => Alert.alert('Couldn’t open maps', address));
  };

  const addToCalendar = async () => {
    setAdding(true);
    try {
      const result = await createEventInCalendarAsync({
        title: `${b.listing.title} at ${b.business.name}`,
        startDate: new Date(startsAt),
        endDate: new Date(endsAt),
        location: home ? `${b.visit_address}, ${b.visit_area}` : address || undefined,
        notes: `Moment booking ${b.code}`,
      });
      if (result.action === 'saved') showToast('Added to your calendar');
    } catch (e) {
      Alert.alert('Couldn’t open your calendar', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setAdding(false);
    }
  };

  const cancel = () => {
    const rule = CANCELLATION_POLICIES[policy];
    const deadline = rule.freeUntilHours === null ? null : new Date(startsAt).getTime() - rule.freeUntilHours * 3_600_000;
    const free = deadline !== null && deadline > now;
    const outcome = b.payment_status === 'unpaid'
      ? 'You haven’t paid yet, so nothing will be charged.'
      : free
        ? `Free cancellation applies: you get a full refund of ${formatPrice(prices.total)}.`
        : 'Free cancellation has ended, so this booking is non-refundable.';
    Alert.alert('Cancel this booking?', `${outcome}\n\n${b.business.name} will be told right away.`, [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Cancel booking',
        style: 'destructive',
        onPress: async () => {
          setCancelling(true);
          try {
            await api.bookings.cancel({ bookingId: b.id, reason: 'Cancelled in the app' });
            await queryClient.invalidateQueries({ queryKey: bookingsKeys.all });
            showToast('Booking cancelled');
          } catch (e) {
            Alert.alert('Couldn’t cancel', e instanceof Error ? e.message : 'Please try again.');
          } finally {
            setCancelling(false);
          }
        },
      },
    ]);
  };

  const saveReschedule = async (visit: ChainedVisit) => {
    setSheet(null);
    try {
      const next = await rescheduleBooking({ bookingId: b.id, startsAt: visit.startsAt, endsAt: visit.endsAt, staffId: visit.times[0]?.staff_id });
      setMoved({ startsAt: next.startsAt, endsAt: next.endsAt });
      showToast(`Moved to ${shortDay(next.startsAt)} at ${clock(next.startsAt)}`);
    } catch (e) {
      Alert.alert('Couldn’t reschedule', e instanceof Error ? e.message : 'Please try again.');
    }
  };

  const bookAgain = () => router.push({ pathname: '/business/[slug]', params: { slug: b.business.slug, tab: 'services' } });
  const review = () => router.push({ pathname: '/business/[slug]/review', params: { slug: b.business.slug, bookingId: b.id } });

  const lines = b.items.length
    ? b.items.map((i) => ({ label: i.quantity > 1 ? `${i.quantity}x ${i.name}` : i.name, value: formatPrice(i.total_amount, { currency: b.currency }) }))
    : [{ label: b.listing.title, value: formatPrice(b.subtotal_amount, { currency: b.currency }) }];
  const logo = api.media.url(b.business.logo_url);
  const status = statusBanner(b, providerWord, startsAt, now);
  const paidLabel = b.payment_status === 'unpaid' ? 'To pay' : payment?.method_summary ? `Paid with ${payment.method_summary.split(' ····')[0]}` : 'Paid';

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.pad, { paddingTop: insets.top + v2Space.headerTop, paddingBottom: insets.bottom + v2Space.screenBottom }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        showsVerticalScrollIndicator={false}
      >
        <BackButton />
        <PageTitle title="Booking details" />
        <View style={styles.content}>
          <View style={[styles.status, { backgroundColor: v2Colors[status.fill] }]} accessible accessibilityLabel={`${status.title}. ${status.note}`}>
            <View style={[styles.statusDot, { backgroundColor: v2Colors[status.dot] }]} />
            <View style={styles.flex}>
              <V2Text variant="body15Bold" color="dark">
                {status.title}
              </V2Text>
              <V2Text variant="body12Medium" color="dark">
                {status.note}
              </V2Text>
            </View>
          </View>

          <DarkCard style={styles.ticket}>
            <Pressable
              onPress={() => router.push({ pathname: '/business/[slug]', params: { slug: b.business.slug } })}
              accessibilityRole="link"
              accessibilityLabel={`${b.business.name}, booking ${b.code}`}
              style={({ pressed }) => [styles.ticketHead, pressed && styles.pressed]}
            >
              <View style={styles.ticketLogo}>{logo ? <Image source={logo} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}</View>
              <View style={styles.flex}>
                <V2Text variant="body16Bold" color="textOnDark" numberOfLines={1}>
                  {b.business.name}
                </V2Text>
                <V2Text variant="body12Medium" color="mutedOnDark">
                  Booking #{b.code}
                </V2Text>
              </View>
            </Pressable>
            <View style={styles.boxes}>
              <Box label="Date" value={shortDay(startsAt)} />
              <Box label={home ? 'Arrives' : 'Check in'} value={clock(startsAt)} />
              <Box label="Ends" value={clock(endsAt)} />
            </View>
          </DarkCard>

          {home ? (
            <Card style={styles.address}>
              <Icon name="v2-landmark" size={B.addressIcon} v2Color="dark" />
              <View style={styles.flex}>
                <V2Text variant="body14Bold" color="dark">
                  {b.visit_address}, {b.visit_area}
                </V2Text>
                <V2Text variant="body12Medium" color="muted">
                  {b.business.name} comes to you
                </V2Text>
              </View>
            </Card>
          ) : address ? (
            <Card style={styles.address}>
              <Icon name="v2-landmark" size={B.addressIcon} v2Color="dark" />
              <View style={styles.flex}>
                <V2Text variant="body14Bold" color="dark" numberOfLines={1}>
                  {address}
                </V2Text>
                {location.distanceKm !== null ? (
                  <V2Text variant="body12Medium" color="muted">
                    {formatDistanceKm(location.distanceKm)} away
                  </V2Text>
                ) : null}
              </View>
              <Pressable onPress={openMaps} accessibilityRole="button" accessibilityLabel="Directions" accessibilityHint="Opens maps" style={({ pressed }) => [styles.directions, pressed && styles.pressed]}>
                <V2Text variant="body12Bold" color="dark">
                  Directions
                </V2Text>
              </Pressable>
            </Card>
          ) : null}

          <View style={styles.actions}>
            <Action icon="v2-chat" label="Message" dot={hasUnread} onPress={openChat} />
            <Action icon="call" label="Call" onPress={call} />
            <Action icon="v2-calendar" label={adding ? 'Opening…' : 'Add to calendar'} disabled={adding} onPress={() => void addToCalendar()} />
          </View>

          <Card style={styles.card}>
            <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
              Your booking
            </V2Text>
            {lines.map((l) => (
              <Line key={l.label} label={l.label} value={l.value} tone="dark" />
            ))}
            <Line label={isTrip(b) ? 'Seats' : 'Guests'} value={`${b.guest_count} ${b.guest_count === 1 ? (isTrip(b) ? 'seat' : 'guest') : isTrip(b) ? 'seats' : 'guests'}`} />
            {b.notes ? <Line label="Notes" value={b.notes} /> : null}
          </Card>

          <Card style={styles.card}>
            <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
              Payment
            </V2Text>
            <Line label="Subtotal" value={formatPrice(prices.subtotal)} />
            <Line label="Service fee and tax" value={formatPrice(prices.serviceFee + prices.tax)} />
            {b.offer_discount_amount > 0 ? <Line label={b.offer_label ?? 'Offer'} value={`- ${formatPrice(b.offer_discount_amount)}`} /> : null}
            {coupon > 0 ? <Line label="Coupon" value={`- ${formatPrice(coupon)}`} /> : null}
            <Line label={paidLabel} value={formatPrice(prices.total)} tone="total" />
          </Card>

          <Card style={styles.card}>
            <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
              Cancellation
            </V2Text>
            <V2Text variant="body14Medium" color="muted">
              {cancellationText(b, policy, startsAt)}
            </V2Text>
          </Card>

          {upcoming ? (
            <View style={styles.buttons}>
              {canReschedule ? <Button label="Reschedule" variant="white" size="compact" onPress={() => setSheet('date')} style={styles.flex} /> : null}
              <Button label={cancelling ? 'Cancelling…' : 'Cancel booking'} variant="danger" size="compact" disabled={cancelling} onPress={cancel} style={styles.flex} />
            </View>
          ) : b.status === 'completed' ? (
            <View style={styles.buttons}>
              {!reviewed ? <Button label="Write a review" variant="dark" size="compact" onPress={review} style={styles.flex} /> : null}
              <Button label="Book again" variant="white" size="compact" onPress={bookAgain} style={styles.flex} />
            </View>
          ) : (
            <Button label="Book again" variant="white" size="compact" onPress={bookAgain} />
          )}

          <Pressable
            onPress={() => router.push('/support')}
            accessibilityRole="button"
            accessibilityLabel="Need help? Moment support is here 24/7"
            style={({ pressed }) => [styles.support, pressed && styles.pressed]}
          >
            <View style={styles.flex}>
              <V2Text variant="body15Bold" color="dark">
                Need help?
              </V2Text>
              <V2Text variant="body12Medium" color="muted">
                Moment support is here 24/7
              </V2Text>
            </View>
            <V2Text variant="h3" color="dark" accessible={false}>
              ›
            </V2Text>
          </Pressable>
        </View>
      </ScrollView>

      {canReschedule && (
        <>
          <DateSheet
            visible={sheet === 'date'}
            serviceIds={[b.listing.id]}
            value={pickedDate ?? toLocalDate(startsAt)}
            onSelect={(d) => {
              setPickedDate(d);
              setSheet('time');
            }}
            onClose={() => setSheet(null)}
          />
          <TimeSheet
            visible={sheet === 'time'}
            serviceIds={[b.listing.id]}
            date={pickedDate}
            minutes={Math.round((new Date(b.ends_at).getTime() - new Date(b.starts_at).getTime()) / 60_000)}
            staff={staff}
            value={null}
            onSave={(v) => void saveReschedule(v)}
            onClose={() => setSheet(null)}
          />
        </>
      )}
    </View>
  );
}

function Box({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.box} accessible accessibilityLabel={`${label}: ${value}`}>
      <V2Text variant="body12Medium" color="mutedOnDark" numberOfLines={1}>
        {label}
      </V2Text>
      <V2Text variant="body14Bold" color="textOnDark" numberOfLines={1}>
        {value}
      </V2Text>
    </View>
  );
}

function Action({ icon, label, dot, disabled, onPress }: { icon: IconName; label: string; dot?: boolean; disabled?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={dot ? `${label}, new messages` : label}
      style={({ pressed }) => [styles.action, pressed && styles.pressed]}
    >
      <View style={styles.actionCircle}>
        <Icon name={icon} size={B.actionIcon} v2Color="dark" />
        {dot ? <UnreadDot ring="bg" style={styles.actionDot} /> : null}
      </View>
      <V2Text variant="body12Bold" color="dark" numberOfLines={1}>
        {label}
      </V2Text>
    </Pressable>
  );
}

function Line({ label, value, tone = 'muted' }: { label: string; value: string; tone?: 'muted' | 'dark' | 'total' }) {
  const variant = tone === 'total' ? 'body15Bold' : 'body14Medium';
  const color = tone === 'muted' ? 'muted' : 'dark';
  return (
    <View style={styles.line} accessible accessibilityLabel={`${label}: ${value}`}>
      <V2Text variant={variant} color={color} style={styles.lineLabel}>
        {label}
      </V2Text>
      <V2Text variant={variant} color={color} style={styles.lineValue} numberOfLines={2}>
        {value}
      </V2Text>
    </View>
  );
}

/** The banner on top: pending orange (1996:3431), confirmed and completed lime, cancelled white. */
function statusBanner(b: BookingDetail, providerWord: string, startsAt: string, now: number): { title: string; note: string; fill: V2ColorToken; dot: V2ColorToken } {
  switch (b.status) {
    case 'pending':
      return { title: `Waiting for the ${providerWord} to confirm`, note: 'We’ll let you know as soon as they reply', fill: 'orangeSoft', dot: 'orange' };
    case 'confirmed': {
      const today = toLocalDate(startsAt) === toLocalDate(now);
      return { title: 'Confirmed', note: `See you ${today ? 'today' : shortDay(startsAt)} at ${clock(startsAt)}`, fill: 'limeSoft', dot: 'dark' };
    }
    case 'completed':
      return { title: 'Completed', note: `Thanks for visiting ${b.business.name}`, fill: 'limeSoft', dot: 'dark' };
    case 'no_show':
      return { title: 'Missed', note: 'This booking was missed', fill: 'orangeSoft', dot: 'orange' };
    case 'cancelled_by_business':
      return { title: `Cancelled by the ${providerWord}`, note: b.cancellation_reason ? `“${b.cancellation_reason}”` : `${b.business.name} cancelled this booking`, fill: 'card', dot: 'orangeText' };
    default:
      return { title: 'Cancelled', note: 'You cancelled this booking', fill: 'card', dot: 'orangeText' };
  }
}

function cancellationText(b: BookingDetail, policy: CancellationPolicyKey, startsAt: string) {
  if (b.status === 'cancelled_by_business') return `${b.business.name} cancelled this booking. Anything you paid is refunded in full.`;
  if (b.status === 'cancelled_by_consumer') return 'You cancelled this booking.';
  if (b.status === 'completed' || b.status === 'no_show') return CANCELLATION_POLICIES[policy].summary;
  return refundNote(policy, startsAt);
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  pad: { paddingHorizontal: v2Space.screenX },
  loading: { marginTop: v2Space.emptyY },
  flex: { flex: 1 },
  content: { gap: v2Space.stack },
  pressed: { opacity: v2Opacity.pressed },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.stack,
    paddingHorizontal: v2Space.bannerX,
    paddingVertical: v2Space.bannerY,
    borderRadius: v2Radii.banner,
  },
  statusDot: { width: B.statusDot, height: B.statusDot, borderRadius: v2Radii.round },
  ticket: { gap: v2Space.stack },
  ticketHead: { flexDirection: 'row', alignItems: 'center', gap: v2Space.stack },
  ticketLogo: { width: B.ticketLogo, height: B.ticketLogo, borderRadius: B.ticketLogoRadius, overflow: 'hidden', backgroundColor: v2Colors.darkRaised },
  boxes: { flexDirection: 'row', gap: B.boxGap },
  box: {
    flex: 1,
    gap: v2Space.lineGap,
    paddingHorizontal: v2Space.stack,
    paddingVertical: v2Space.cardGap,
    borderRadius: v2Radii.tile,
    backgroundColor: v2Colors.darkRaised,
  },
  address: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.stack,
    paddingHorizontal: v2Space.bannerX,
    paddingVertical: v2Space.bannerY,
  },
  directions: {
    paddingHorizontal: v2Listing.directionsX,
    paddingVertical: v2Listing.directionsY,
    borderRadius: v2Radii.tile,
    backgroundColor: v2Colors.limeSoft,
  },
  actions: { flexDirection: 'row', gap: B.actionsGap },
  action: {
    flex: 1,
    alignItems: 'center',
    gap: B.actionGap,
    paddingHorizontal: B.actionX,
    paddingVertical: B.actionY,
    borderRadius: v2Radii.row,
    backgroundColor: v2Colors.card,
  },
  actionCircle: {
    width: B.actionCircle,
    height: B.actionCircle,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionDot: { position: 'absolute', top: -v2Sizes.avatarBorder, right: -v2Sizes.avatarBorder },
  card: { gap: v2Space.cardGap },
  line: { flexDirection: 'row', alignItems: 'flex-start', gap: v2Space.stack },
  lineLabel: { flexShrink: 0 },
  lineValue: { flex: 1, textAlign: 'right' },
  buttons: { flexDirection: 'row', gap: v2Space.cardGap },
  support: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.stack,
    paddingHorizontal: v2Space.bannerX,
    paddingVertical: v2Space.bannerY,
    borderRadius: v2Radii.card,
    backgroundColor: v2Colors.card,
  },
});
