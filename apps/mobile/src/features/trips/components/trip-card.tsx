import { formatPrice, toLocalDate, v2Colors, v2Opacity, v2Space, v2Trips } from '@moment/shared';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { Pill, V2Text } from '@/components/v2';
import { seatsText } from '@/features/discovery/labels';
import { inDaysLabel } from '@/features/groups/labels';
import { api } from '@/lib/api';
import { runnerPill, tripCardTitle, tripDates } from '../labels';
import type { GroupTrip, MyTrip } from '../queries';

const T = v2Trips;

/**
 * Trip card on the Group Trips tab (1977:4380): photo with the lime seats
 * pill, title, who runs it (Tour company / Local guide), dates, price per
 * person and "View trip". The whole card opens Tour detail.
 */
export function TripCard({ trip, onPress }: { trip: GroupTrip; onPress: () => void }) {
  const photo = api.media.url(trip.cover_url);
  const runner = runnerPill(trip.provider_type);
  const title = tripCardTitle(trip.title, trip.next_starts_at, trip.next_ends_at);
  const dates = tripDates(trip.next_starts_at, trip.next_ends_at);
  const price = `${formatPrice(trip.price_amount, { currency: trip.currency })}${trip.price_unit === 'per_person' ? ' / person' : ''}`;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${trip.business_name}, ${dates}, ${price}, ${seatsText(trip.seats_left)}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.photo}>
        {photo ? <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
        <Pill label={seatsText(trip.seats_left)} variant="lime" style={styles.seats} />
      </View>
      <View style={styles.body}>
        <V2Text variant="body16Bold" color="dark" numberOfLines={1}>
          {title}
        </V2Text>
        <View style={styles.runner}>
          <V2Text variant="body12Medium" color="muted" numberOfLines={1} style={styles.shrink}>
            {trip.business_name}
          </V2Text>
          <Pill label={runner.label} variant={runner.variant} />
        </View>
        <View style={styles.bottom}>
          <View style={styles.shrink}>
            <V2Text variant="body12Medium" color="muted">
              {dates}
            </V2Text>
            <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
              {price}
            </V2Text>
          </View>
          <View style={styles.view}>
            <V2Text variant="body14Bold" color="lime">
              View trip
            </V2Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

/** "Your next trip" (1977:4364): dark card, photo, "Hunza & Khunjerab · 12 Jul" and "In 3 days". Opens the trip group. */
export function NextTripCard({ trip, now, onPress }: { trip: MyTrip; now: number; onPress: () => void }) {
  const photo = api.media.url(trip.cover_url);
  const when = inDaysLabel(toLocalDate(trip.starts_at), now);
  const started = new Date(trip.starts_at).getTime() <= now;
  const line = `${trip.title} · ${tripDates(trip.starts_at, trip.ends_at)}`;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Your next trip, ${line}, ${started ? 'on now' : when}. Opens the trip group`}
      style={({ pressed }) => [styles.next, pressed && styles.pressed]}
    >
      <View style={styles.nextPhoto}>{photo ? <Image source={{ uri: photo }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}</View>
      <View style={styles.nextText}>
        <V2Text variant="body12Medium" color="mutedOnDark">
          {started ? 'You’re on this trip' : 'Your next trip'}
        </V2Text>
        <V2Text variant="body15Bold" color="textOnDark" numberOfLines={1}>
          {line}
        </V2Text>
      </View>
      <Pill label={started ? 'On now' : when} variant="lime" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: v2Opacity.pressed },
  shrink: { flexShrink: 1 },
  card: { gap: v2Space.cardGap, borderRadius: T.cardRadius, backgroundColor: v2Colors.card, overflow: 'hidden' },
  photo: { height: T.cardPhoto, backgroundColor: v2Colors.mutedOnDark },
  seats: { position: 'absolute', left: T.cardPillInset, top: T.cardPillInset },
  body: { paddingHorizontal: T.cardX, paddingVertical: T.cardY, gap: T.cardGap },
  runner: { flexDirection: 'row', alignItems: 'center', gap: T.runnerGap },
  bottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: T.runnerGap },
  view: { paddingHorizontal: T.viewX, paddingVertical: T.viewY, borderRadius: T.viewRadius, backgroundColor: v2Colors.dark },
  next: { flexDirection: 'row', alignItems: 'center', gap: T.nextGap, padding: T.nextPadding, borderRadius: T.nextRadius, backgroundColor: v2Colors.dark },
  nextPhoto: { width: T.nextPhoto, height: T.nextPhoto, borderRadius: T.nextPhotoRadius, overflow: 'hidden', backgroundColor: v2Colors.darkRaised },
  nextText: { flex: 1, gap: v2Space.lineGap },
});
