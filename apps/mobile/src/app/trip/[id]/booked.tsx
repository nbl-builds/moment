import { v2Colors, v2Opacity, v2Radii, v2Sizes, v2Space, v2Trips } from '@moment/shared';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { Icon } from '@/components/ui/icon';
import { AvatarStack, Button, Pill, V2Text } from '@/components/v2';
import { useMyProfile, useSession } from '@/features/auth/use-session';
import { useListing } from '@/features/booking/queries';
import { toAvatar } from '@/features/groups/components/people';
import { activeMembers, useGroup } from '@/features/groups/queries';
import { holdLabel } from '@/features/plans/labels';
import { sendPlanReminder } from '@/features/plans/mock';
import { usePlan } from '@/features/plans/queries';
import { tripDates } from '@/features/trips/labels';
import { useMyTrips, useTripDepartures } from '@/features/trips/queries';
import { api } from '@/lib/api';

const T = v2Trips;
const ORBIT_OUTER = require('../../../../assets/v2/trips/orbit-outer-320x198.png');
const ORBIT_INNER = require('../../../../assets/v2/trips/orbit-inner-230x143.png');

/**
 * Seats booked (2012:2524): the ticket inside the orbits, who is going, then
 * what happened: I joined the hosted trip group, the trip was added to my
 * group's plan, and who still has to pay (Remind). Friends join the trip
 * group once their share is paid.
 */
export default function SeatsBookedScreen() {
  const { id, slot, seats, tripGroupId, planId, groupId, unpaid } = useLocalSearchParams<{
    id: string;
    slot: string;
    seats: string;
    tripGroupId?: string;
    planId?: string;
    groupId?: string;
    unpaid?: string;
  }>();
  const insets = useSafeAreaInsets();
  const me = useSession()?.user.id;
  const profile = useMyProfile();
  const listing = useListing(id);
  const departures = useTripDepartures(id);
  const trips = useMyTrips();
  const plan = usePlan(planId);
  const group = useGroup(groupId);
  const [now] = useState(() => Date.now());
  const [reminding, setReminding] = useState(false);

  const l = listing.data;
  const dep = departures.data?.departures.find((d) => d.id === slot);
  const trip = trips.data?.find((t) => t.group_id === tripGroupId);
  const host = l?.business?.name ?? 'the host';
  const photo = l ? api.media.url([...l.media].sort((a, b) => a.sort_order - b.sort_order)[0]?.url ?? null) : null;
  const count = Number(seats) || 1;

  const people = group.data ? activeMembers(group.data.members) : profile.data ? [profile.data.profile] : [];
  const pending = (plan.data?.split?.shares ?? []).filter((s) => s.status === 'pending');
  const pendingOthers = pending.filter((s) => s.user_id !== me);
  const myShareOpen = pending.some((s) => s.user_id === me);
  const hold = holdLabel(plan.data?.split?.hold_until ?? null, now);

  const remind = async () => {
    if (!planId || !pendingOthers.length) return;
    setReminding(true);
    await sendPlanReminder({ planId, userIds: pendingOthers.map((s) => s.user_id), kind: 'payment' });
    setReminding(false);
    showToast(`Reminded ${pendingOthers.length} ${pendingOthers.length === 1 ? 'friend' : 'friends'} to pay`);
  };

  // The seats are booked either way: wait for the trip, and if it fails the ticket uses its fallbacks.
  if (listing.isPending) {
    return (
      <View style={[styles.screen, styles.loading]}>
        <ActivityIndicator color={v2Colors.dark} accessibilityLabel="Loading" />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + v2Space.stack, paddingHorizontal: v2Space.screenX }}
      >
        <View style={[styles.art, { marginTop: insets.top }]} accessible accessibilityLabel={`${l?.title ?? 'Trip'}, ${count} ${count === 1 ? 'seat' : 'seats'} booked`}>
          <Image source={ORBIT_OUTER} style={[styles.orbit, { width: T.bookedOuter.width, height: T.bookedOuter.height, top: T.bookedOuter.top - T.bookedFrameTop, marginLeft: -T.bookedOuter.width / 2 }]} contentFit="contain" />
          <Image source={ORBIT_INNER} style={[styles.orbit, { width: T.bookedInner.width, height: T.bookedInner.height, top: T.bookedInner.top - T.bookedFrameTop, marginLeft: -T.bookedInner.width / 2 }]} contentFit="contain" />
          <View style={styles.ticket}>
            <View style={styles.ticketPhoto}>{photo ? <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}</View>
            <View style={styles.flex}>
              <V2Text variant="body15Bold" color="textOnDark" numberOfLines={1}>
                {(l?.title ?? 'Your trip').replace(/ & /g, ' and ')}
              </V2Text>
              <V2Text variant="body12Medium" color="mutedOnDark" numberOfLines={1}>
                {`${count} ${count === 1 ? 'seat' : 'seats'}${dep ? ` · ${tripDates(dep.starts_at, dep.ends_at)}` : ''}`}
              </V2Text>
            </View>
            <View style={styles.check}>
              <Icon name="check-large" size={v2Sizes.icon} v2Color="dark" />
            </View>
          </View>
          {people.length ? <AvatarStack people={people.map(toAvatar)} max={4} size="lg" on="card" style={styles.faces} /> : null}
        </View>

        <View style={styles.copy}>
          <V2Text variant="h1" color="dark" align="center" accessibilityRole="header">
            {count === 1 ? 'Your seat is booked!' : 'Your seats are booked!'}
          </V2Text>
          <V2Text variant="body15Medium" color="muted" align="center">
            {tripGroupId ? `We’ve added you to the trip group run by ${host}.` : `${host} will be in touch before the trip.`}
          </V2Text>
        </View>

        <View style={styles.rows}>
          {tripGroupId ? (
            <Row
              title="Trip group joined"
              line={trip ? `${host} · ${trip.travellers} ${trip.travellers === 1 ? 'traveller' : 'travellers'}` : host}
              trailing={<Pill label="Official" variant="lime" />}
            />
          ) : null}
          {planId && group.data ? <Row title="Added to your plan" line={`${group.data.name} · ${plan.data?.title ?? l?.title ?? ''}`} /> : null}
          {pendingOthers.length ? (
            <Row
              tone="orangeSoft"
              title={`${pendingOthers.length} ${pendingOthers.length === 1 ? 'friend still needs' : 'friends still need'} to pay`}
              line={hold ? `Seats held until ${hold}` : 'They get a pay link in the group'}
              trailing={
                <Pressable
                  onPress={() => void remind()}
                  disabled={reminding}
                  accessibilityRole="button"
                  accessibilityLabel="Remind them to pay"
                  style={({ pressed }) => [styles.remind, (pressed || reminding) && styles.pressed]}
                >
                  <V2Text variant="body12Bold" color="dark">
                    Remind
                  </V2Text>
                </Pressable>
              }
            />
          ) : null}
          {unpaid || myShareOpen ? (
            <Row tone="orangeSoft" title="Your payment didn’t go through" line="Your seats are held. Pay from the group’s Split payment." />
          ) : null}
        </View>

        <View style={styles.actions}>
          {tripGroupId ? <Button label="Open trip group" onPress={() => router.replace({ pathname: '/trip-group/[id]', params: { id: tripGroupId } })} /> : null}
          <Button label="See my bookings" variant="grey" onPress={() => router.replace('/(tabs)/bookings')} />
        </View>
      </ScrollView>
    </View>
  );
}

function Row({ title, line, trailing, tone = 'bg' }: { title: string; line: string; trailing?: React.ReactNode; tone?: 'bg' | 'orangeSoft' }) {
  return (
    <View style={[styles.row, { backgroundColor: v2Colors[tone] }]}>
      <View style={styles.flex}>
        <V2Text variant="body15Bold" color="dark">
          {title}
        </V2Text>
        <V2Text variant="body12Medium" color="muted">
          {line}
        </V2Text>
      </View>
      {trailing}
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { alignItems: 'center', justifyContent: 'center' },
  screen: { flex: 1, backgroundColor: v2Colors.card },
  flex: { flex: 1 },
  pressed: { opacity: v2Opacity.pressed },
  art: { height: T.bookedArt - T.bookedFrameTop, alignItems: 'center' },
  orbit: { position: 'absolute', left: '50%' },
  ticket: {
    position: 'absolute',
    top: T.bookedTicketTop - T.bookedFrameTop,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.cardGap,
    padding: T.ticketPadding,
    borderRadius: T.sectionRadius,
    backgroundColor: v2Colors.dark,
  },
  ticketPhoto: { width: T.ticketPhoto, height: T.ticketPhoto, borderRadius: T.ticketPhotoRadius, overflow: 'hidden', backgroundColor: v2Colors.darkRaised },
  check: { width: T.ticketCheck, height: T.ticketCheck, borderRadius: v2Radii.round, alignItems: 'center', justifyContent: 'center', backgroundColor: v2Colors.lime },
  faces: { position: 'absolute', top: T.bookedFacesTop - T.bookedFrameTop },
  copy: { gap: v2Space.cardGap, alignItems: 'center' },
  rows: { marginTop: v2Space.titleBottom, gap: T.bookedRowsGap },
  row: { flexDirection: 'row', alignItems: 'center', gap: v2Space.cardGap, paddingHorizontal: T.bookedRowX, paddingVertical: T.bookedRowY, borderRadius: T.bookedRowRadius },
  remind: { paddingHorizontal: T.remindX, paddingVertical: T.remindY, borderRadius: T.remindRadius, backgroundColor: v2Colors.card },
  actions: { marginTop: v2Space.titleBottom, gap: T.bookedRowsGap },
});
