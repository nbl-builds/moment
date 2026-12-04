import { formatPrice, isApiError, v2Colors, v2Opacity, v2Radii, v2Sizes, v2Space, v2Trips, type TripPayerMode } from '@moment/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AvatarStack, BackButton, EmptyState, PageTitle, Radio, SegmentedControl, StickyActionBar, V2Text } from '@/components/v2';
import { useGuestGate } from '@/features/auth/guest-gate';
import { useSession } from '@/features/auth/use-session';
import { PaymentSheet } from '@/features/booking/components/payment-sheet';
import { usePayOptions, type PayOption } from '@/features/booking/payment';
import { useListing } from '@/features/booking/queries';
import { toAvatar } from '@/features/groups/components/people';
import { memberCount } from '@/features/groups/labels';
import { activeMembers } from '@/features/groups/queries';
import { Skeleton } from '@/features/home/components/skeleton';
import { payForSeats } from '@/features/trips/checkout';
import { GroupPickerSheet, useOwnGroups } from '@/features/trips/components/group-picker-sheet';
import { tripDates } from '@/features/trips/labels';
import { useBookTripSeats, useTripDepartures } from '@/features/trips/queries';

const T = v2Trips;
type Who = 'solo' | 'group';
const WHO = [
  { value: 'solo', label: 'Just me' },
  { value: 'group', label: 'With my group' },
] as const;

/**
 * Book seats (2012:2446): just me, or with one of my groups; how many seats;
 * and with a group, whether everyone pays their own seat (a pay link: the
 * group's split payment, Phase 8c) or I pay for everyone. Booking runs
 * `book_trip_seats` (create_booking: seats left, no double booking), then the
 * mocked payment, then Seats booked.
 */
export default function BookSeatsScreen() {
  const { id, slot } = useLocalSearchParams<{ id: string; slot: string }>();
  const insets = useSafeAreaInsets();
  const me = useSession()?.user.id;
  const listing = useListing(id);
  const departures = useTripDepartures(id);
  const groups = useOwnGroups();
  const book = useBookTripSeats();
  const { requireAccount } = useGuestGate();

  const [who, setWho] = useState<Who>('solo');
  const [groupId, setGroupId] = useState<string | null>(null);
  const [seatsPicked, setSeats] = useState<number | null>(null);
  const [payer, setPayer] = useState<TripPayerMode>('each');
  const [sheet, setSheet] = useState<'group' | 'pay' | null>(null);
  const [busy, setBusy] = useState(false);

  const l = listing.data;
  const dep = departures.data?.departures.find((d) => d.id === slot);
  const group = groups.rows.find((r) => r.group.id === groupId) ?? groups.rows[0] ?? null;
  const people = group ? activeMembers(group.group.members) : [];
  const withGroup = who === 'group' && group !== null;
  const maxSeats = Math.max(1, Math.min(dep?.seats_left ?? 1, l?.max_guests ?? 1));
  const seats = Math.min(seatsPicked ?? (withGroup ? Math.max(people.length, 1) : 1), maxSeats);

  const total = (l?.price_amount ?? 0) * seats;
  const each = withGroup ? Math.round(total / Math.max(people.length, 1)) : total;
  const due = withGroup ? (payer === 'one' ? total : each) : total;
  const pay = usePayOptions(due);
  // A new key whenever what is being booked changes; retries of the same booking reuse it.
  const [visit] = useState(() => Date.now().toString(36));
  const key = `trip-${slot}-${who}-${group?.group.id ?? 'solo'}-${seats}-${payer}-${visit}`;

  if (!l || !departures.data) {
    return (
      <Shell title="Book seats" insets={insets.top}>
        {listing.isError || departures.isError ? (
          <EmptyState title="Couldn’t load this trip" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void Promise.all([listing.refetch(), departures.refetch()]) }} />
        ) : (
          [0, 1, 2].map((i) => <Skeleton key={i} width="100%" height={T.cover / 3} radius={T.sectionRadius} tone="white" />)
        )}
      </Shell>
    );
  }
  if (!dep || !dep.bookable || dep.seats_left === 0) {
    return (
      <Shell title="Book seats" subtitle={l.title} insets={insets.top}>
        <EmptyState
          title={dep && dep.bookable ? 'This departure is full' : 'Bookings have closed'}
          body="Pick another date on the trip page."
          action={{ label: 'Back to the trip', onPress: () => router.back() }}
        />
      </Shell>
    );
  }

  const switchWho = (next: Who) => {
    setWho(next);
    setSeats(null);
    if (next === 'group' && groups.isSuccess && groups.rows.length === 0) setSheet('group');
  };

  const confirm = async (option: PayOption) => {
    if (!me) return;
    setSheet(null);
    setBusy(true);
    let booked;
    try {
      booked = await book.mutateAsync({
        slotId: dep.id,
        seats,
        groupId: withGroup ? group.group.id : undefined,
        payerMode: withGroup ? payer : undefined,
        idempotencyKey: key,
      });
    } catch (e) {
      setBusy(false);
      const taken = isApiError(e) && e.code === 'conflict';
      Alert.alert(taken ? 'Couldn’t book these seats' : 'Something went wrong', e instanceof Error && e.message ? e.message : 'Please try again.', [
        { text: 'OK', onPress: () => (taken ? void departures.refetch() : undefined) },
      ]);
      return;
    }
    let paid = true;
    try {
      await payForSeats({ booking: booked, payer: withGroup ? payer : null, option, me });
    } catch {
      // The seats are booked and held; the payment can be finished from Split payment.
      paid = false;
    }
    setBusy(false);
    router.replace({
      pathname: '/trip/[id]/booked',
      params: {
        id: l.id,
        slot: dep.id,
        seats: String(seats),
        ...(booked.trip_group_id ? { tripGroupId: booked.trip_group_id } : null),
        ...(booked.plan_id && withGroup ? { planId: booked.plan_id, groupId: group.group.id } : null),
        ...(paid ? null : { unpaid: '1' }),
      },
    });
  };

  const action = !withGroup ? (seats > 1 ? `Pay for ${seats} seats` : 'Pay my seat') : payer === 'one' ? 'Pay for everyone' : 'Pay my seat';
  const price = (n: number) => formatPrice(n, { currency: l.currency });

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: insets.bottom + v2Sizes.stickyBarSpace + v2Space.stack }}
      >
        <BackButton />
        <PageTitle title="Book seats" subtitle={`${l.title.replace(/ & /g, ' and ')} · ${tripDates(dep.starts_at, dep.ends_at)}`} />
        <View style={styles.content}>
          <View style={styles.card}>
            <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
              Who’s going?
            </V2Text>
            <SegmentedControl options={WHO} value={who} onChange={switchWho} tone="dark" />
            {who === 'group' && group ? (
              <Pressable
                onPress={() => setSheet('group')}
                accessibilityRole="button"
                accessibilityLabel={`${group.group.name}, ${memberCount(people.length)}. Change group`}
                style={({ pressed }) => [styles.groupRow, pressed && styles.pressed]}
              >
                <AvatarStack people={people.map(toAvatar)} max={3} size="md" on="bg" style={styles.faces} />
                <View style={styles.flex}>
                  <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
                    {group.group.name}
                  </V2Text>
                  <V2Text variant="body12Medium" color="muted">
                    {memberCount(people.length)}
                  </V2Text>
                </View>
                <V2Text variant="body14Bold" color="dark">
                  Change
                </V2Text>
              </Pressable>
            ) : null}
          </View>

          <View style={[styles.card, styles.seatsRow]}>
            <View style={styles.flex}>
              <V2Text variant="body16Bold" color="dark">
                Seats
              </V2Text>
              <V2Text variant="body12Medium" color="muted">
                {`${dep.seats_left} left on this trip`}
              </V2Text>
            </View>
            <View style={styles.stepper}>
              <StepButton glyph="–" label="Fewer seats" dark={false} disabled={seats <= 1} onPress={() => setSeats(seats - 1)} />
              <V2Text variant="h3" color="dark" accessibilityLabel={`${seats} seats`} accessibilityLiveRegion="polite">
                {seats}
              </V2Text>
              <StepButton glyph="+" label="More seats" dark disabled={seats >= maxSeats} onPress={() => setSeats(seats + 1)} />
            </View>
          </View>

          {withGroup ? (
            <View style={styles.card}>
              <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
                How do you want to pay?
              </V2Text>
              <PayOptionRow
                title="Everyone pays their own seat"
                subtitle={`${price(each)} each · friends get a pay link`}
                selected={payer === 'each'}
                onPress={() => setPayer('each')}
              />
              <PayOptionRow title="I’ll pay for everyone" subtitle={`${price(total)} in one go`} selected={payer === 'one'} onPress={() => setPayer('one')} />
            </View>
          ) : null}

          {withGroup && payer === 'each' ? (
            <View style={styles.tip}>
              <V2Text variant="body14Bold" color="dark" style={styles.flex}>
                Seats are held until 9 PM tomorrow while everyone pays.
              </V2Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <StickyActionBar
        label={withGroup && payer === 'each' ? 'Your share' : 'Total'}
        value={price(due)}
        action={{ label: action, onPress: () => requireAccount('book', () => setSheet('pay')), loading: busy, disabled: busy || (who === 'group' && !group) }}
      />

      <PaymentSheet
        visible={sheet === 'pay'}
        options={pay.options}
        value={pay.options[0]?.id}
        total={due}
        onSelect={(o) => void confirm(o)}
        onAddCard={() => {
          setSheet(null);
          router.push('/payment-methods');
        }}
        onClose={() => setSheet(null)}
      />
      <GroupPickerSheet
        visible={sheet === 'group'}
        title="Book with a group"
        subtitle="Everyone in the group joins the plan for this trip."
        action="Book with this group"
        selectedId={group?.group.id ?? null}
        onClose={() => {
          setSheet(null);
          if (!group) setWho('solo');
        }}
        onPick={(row) => {
          setGroupId(row.group.id);
          setSeats(null);
          setSheet(null);
        }}
      />
    </View>
  );
}

function Shell({ title, subtitle, insets, children }: { title: string; subtitle?: string; insets: number; children: React.ReactNode }) {
  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={{ paddingTop: insets + v2Space.headerTop, paddingHorizontal: v2Space.screenX }}>
        <BackButton />
        <PageTitle title={title} subtitle={subtitle} />
        <View style={styles.content}>{children}</View>
      </ScrollView>
    </View>
  );
}

/** Seats stepper (2012:2498): grey "–" and dark "+" 40pt circles. */
function StepButton({ glyph, label, dark, disabled, onPress }: { glyph: string; label: string; dark: boolean; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      hitSlop={4}
      style={({ pressed }) => [styles.step, { backgroundColor: v2Colors[dark ? 'dark' : 'bg'] }, disabled && styles.disabled, pressed && styles.pressed]}
    >
      <V2Text variant="h3" color={dark ? 'lime' : 'dark'}>
        {glyph}
      </V2Text>
    </Pressable>
  );
}

/** Payer option (2012:2506): dark when chosen with a lime dot, grey otherwise. */
function PayOptionRow({ title, subtitle, selected, onPress }: { title: string; subtitle: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={`${title}, ${subtitle}`}
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.option, { backgroundColor: v2Colors[selected ? 'dark' : 'bg'] }, pressed && styles.pressed]}
    >
      <View style={styles.flex}>
        <V2Text variant="body15Bold" color={selected ? 'textOnDark' : 'dark'}>
          {title}
        </V2Text>
        <V2Text variant="body12Medium" color={selected ? 'mutedOnDark' : 'muted'}>
          {subtitle}
        </V2Text>
      </View>
      <Radio selected={selected} size="sm" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  flex: { flex: 1 },
  pressed: { opacity: v2Opacity.pressed },
  disabled: { opacity: v2Opacity.disabled },
  content: { gap: v2Space.stack },
  card: { gap: T.sectionGap, padding: T.sectionPadding, borderRadius: T.sectionRadius, backgroundColor: v2Colors.card },
  groupRow: { flexDirection: 'row', alignItems: 'center', gap: T.sectionGap, padding: T.groupRowPadding, borderRadius: T.groupRowRadius, backgroundColor: v2Colors.bg },
  faces: { flexShrink: 0 },
  seatsRow: { flexDirection: 'row', alignItems: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: T.stepperGap },
  step: { width: T.stepper, height: T.stepper, borderRadius: v2Radii.round, alignItems: 'center', justifyContent: 'center' },
  option: { flexDirection: 'row', alignItems: 'center', gap: T.sectionGap, padding: T.optionPadding, borderRadius: T.optionRadius },
  tip: { flexDirection: 'row', paddingHorizontal: v2Space.bannerX, paddingVertical: v2Space.bannerY, borderRadius: T.tipRadius, backgroundColor: v2Colors.limeSoft },
});
