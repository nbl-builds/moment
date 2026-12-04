import { formatPrice, v2Booking, v2Colors, v2Opacity, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import { createEventInCalendarAsync } from 'expo-calendar/legacy';
import { Image } from 'expo-image';
import { ScreenStatusBar } from '@/lib/status-bar';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { Button, V2Text } from '@/components/v2';
import { api } from '@/lib/api';
import type { ConfirmedKind } from '../checkout';
import { clock, shortDay, weekdayName } from '../format';
import { InfoBoxes } from './confirm-parts';

const B = v2Booking;

/** Everything Booking confirmed shows, captured when Confirm and pay succeeds (the draft is cleared then). */
export interface ConfirmedInfo {
  kind: ConfirmedKind;
  businessName: string;
  logoUrl: string | null;
  /** "Ayesha Khan will come to you" instead of "will see you". */
  homeVisit: boolean;
  code: string | null;
  bookingId: string | null;
  /** Services and sessions. */
  startsAt: string | null;
  endsAt: string | null;
  /** Third box: "4 guests", "1 hr 45 min". */
  extra: { label: string; value: string } | null;
  /** Memberships: plan and billing. */
  plan: { name: string; period: string } | null;
  payLabel: string;
  total: number;
  /** For the calendar event. */
  title: string;
  location: string | null;
}

/**
 * Booking confirmed (1994:4521): a dark screen with the lime check, "You're
 * booked!", the ticket, View booking, Add to calendar (expo-calendar, the
 * system's add event screen) and Share with group (the share sheet until
 * Groups v2 can take it).
 */
export function BookingConfirmed({ info, onViewBooking, onDone }: { info: ConfirmedInfo; onViewBooking: () => void; onDone: () => void }) {
  const insets = useSafeAreaInsets();
  const [adding, setAdding] = useState(false);
  const uri = api.media.url(info.logoUrl);
  const copy = COPY(info);

  const addToCalendar = async () => {
    if (!info.startsAt || !info.endsAt) return;
    setAdding(true);
    try {
      const result = await createEventInCalendarAsync({
        title: info.title,
        startDate: new Date(info.startsAt),
        endDate: new Date(info.endsAt),
        location: info.location ?? undefined,
        notes: info.code ? `Moment booking ${info.code}` : undefined,
      });
      if (result.action === 'saved') showToast('Added to your calendar');
    } catch (e) {
      Alert.alert('Couldn’t open your calendar', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setAdding(false);
    }
  };

  const share = () =>
    void Share.share({
      message: info.startsAt
        ? `I booked ${info.title} at ${info.businessName}, ${shortDay(info.startsAt)} at ${clock(info.startsAt)}. Join me?`
        : `I joined ${info.title} at ${info.businessName} on Moment.`,
    });

  const boxes = info.plan
    ? [
        { label: 'Plan', value: info.plan.name },
        { label: 'Billing', value: info.plan.period },
      ]
    : [
        ...(info.startsAt ? [{ label: 'Date', value: shortDay(info.startsAt) }, { label: 'Time', value: clock(info.startsAt) }] : []),
        ...(info.extra ? [info.extra] : []),
      ];

  return (
    <View style={styles.screen}>
      <ScreenStatusBar style="light" />
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + B.doneTop }]} showsVerticalScrollIndicator={false}>
        <View style={styles.check} accessible={false}>
          <V2Text variant="h1" color="dark">
            ✓
          </V2Text>
        </View>
        <V2Text variant="h1" color="textOnDark" align="center" accessibilityRole="header" accessibilityLiveRegion="polite">
          {copy.title}
        </V2Text>
        <V2Text variant="body14Medium" color="mutedOnDark" align="center">
          {copy.body}
        </V2Text>
        <View style={styles.ticket}>
          <View style={styles.ticketHead}>
            <View style={styles.logo}>{uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} /> : null}</View>
            <View style={styles.flex}>
              <V2Text variant="body16Bold" color="dark" numberOfLines={1}>
                {info.businessName}
              </V2Text>
              {info.code ? (
                <V2Text variant="body12Medium" color="muted">
                  {`Booking #${info.code}`}
                </V2Text>
              ) : null}
            </View>
          </View>
          {boxes.length ? <InfoBoxes items={boxes} /> : null}
          <View style={styles.paid}>
            <V2Text variant="body14Medium" color="muted" style={styles.flex}>
              {`${info.kind === 'confirmed' ? 'Paid' : 'Paying'} with ${info.payLabel}`}
            </V2Text>
            <V2Text variant="body15Bold" color="dark">
              {formatPrice(info.total)}
            </V2Text>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, v2Space.stack) }]}>
        {info.kind === 'membership' ? (
          <Button label="Done" variant="lime" onPress={onDone} />
        ) : (
          <>
            <Button label="View booking" variant="lime" onPress={onViewBooking} disabled={!info.bookingId} />
            <View style={styles.row}>
              <DarkButton label={adding ? 'Opening…' : 'Add to calendar'} onPress={() => void addToCalendar()} disabled={adding || !info.startsAt} />
              <DarkButton label="Share with group" onPress={share} />
            </View>
          </>
        )}
      </View>
    </View>
  );
}

/** The 52pt grey-on-dark buttons ("Add to calendar", "Share with group"). */
function DarkButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.dark, pressed && styles.pressed, disabled && styles.off]}
    >
      <V2Text variant="body14Bold" color="textOnDark" numberOfLines={1}>
        {label}
      </V2Text>
    </Pressable>
  );
}

function COPY(info: ConfirmedInfo): { title: string; body: string } {
  const when = info.startsAt ? ` on ${weekdayName(info.startsAt)}` : '';
  const meet = info.homeVisit ? `${info.businessName} will come to you${when}.` : `${info.businessName} will see you${when}.`;
  switch (info.kind) {
    case 'confirmed':
      return { title: 'You’re booked!', body: `It’s in your Bookings. ${meet}` };
    case 'request':
      return { title: 'Request sent!', body: `${info.businessName} will confirm it soon. We’ll let you know in Bookings.` };
    case 'membership':
      return { title: 'Request sent!', body: `${info.businessName} will confirm your membership soon. We’ll let you know.` };
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.dark },
  flex: { flex: 1, gap: v2Space.lineGap },
  content: { paddingHorizontal: v2Space.screenX, gap: v2Space.sheetGap, alignItems: 'center', paddingBottom: v2Space.sheetGap },
  check: {
    width: B.doneCheck,
    height: B.doneCheck,
    borderRadius: B.doneCheck / 2,
    backgroundColor: v2Colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ticket: { alignSelf: 'stretch', gap: v2Space.rowGap, padding: B.ticketPadding, borderRadius: v2Radii.cardLg, backgroundColor: v2Colors.card },
  ticketHead: { flexDirection: 'row', alignItems: 'center', gap: v2Space.rowGap },
  logo: { width: B.ticketLogo, height: B.ticketLogo, borderRadius: B.ticketLogoRadius, overflow: 'hidden', backgroundColor: v2Colors.bg },
  paid: { flexDirection: 'row', alignItems: 'center', gap: v2Space.rowGap },
  actions: { paddingHorizontal: v2Space.screenX, gap: B.doneButtonGap },
  row: { flexDirection: 'row', gap: B.doneButtonGap },
  dark: {
    flex: 1,
    height: v2Sizes.buttonCompact,
    borderRadius: v2Radii.button,
    backgroundColor: v2Colors.darkRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: v2Opacity.pressed },
  off: { opacity: v2Opacity.disabled },
});
