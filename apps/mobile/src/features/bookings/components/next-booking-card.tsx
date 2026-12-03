import { v2Bookings, v2Colors, v2Opacity, v2Radii, v2Scrim, v2Space, withAlpha } from '@moment/shared';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';
import { Pill, UnreadDot, V2Text } from '@/components/v2';
import { api } from '@/lib/api';
import { heroSubtitle, isTrip, rowPhoto, whenLabel } from '../labels';
import type { BookingRow } from '../queries';

const SCRIM_COLORS = v2Scrim.colors.map((a) => withAlpha(v2Colors.dark, a)) as [string, string, ...string[]];
const SCRIM_LOCATIONS = [...v2Scrim.locations] as [number, number, ...number[]];

/**
 * "Next booking" (1995:3435): the soonest upcoming booking as a 190pt photo
 * card with a lime "Tomorrow" pill and a white status pill, the title, "Glow
 * Studio · Sat 24 Jan, 3:00 PM" and a lime Details key. Orange dot top right
 * for unread messages (not in Figma).
 */
export function NextBookingCard({ booking: b, now, unread, onPress }: { booking: BookingRow; now: number; unread: boolean; onPress: () => void }) {
  const photo = api.media.url(rowPhoto(b));
  const when = whenLabel(b.starts_at, now);
  const status = b.status === 'pending' ? 'Pending' : isTrip(b) ? 'Group trip' : 'Confirmed';
  const subtitle = heroSubtitle(b);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Next booking: ${b.listing.title}, ${when}, ${status}, ${subtitle}${unread ? ', new messages' : ''}`}
      accessibilityHint="Opens the booking details"
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {photo ? <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
      <LinearGradient colors={SCRIM_COLORS} locations={SCRIM_LOCATIONS} style={StyleSheet.absoluteFill} pointerEvents="none" />
      <View style={styles.pills}>
        <Pill label={when} variant="lime" />
        <Pill label={status} variant="card" />
        <View style={styles.flex} />
        {unread ? <UnreadDot ring="card" /> : null}
      </View>
      <View style={styles.bottom}>
        <View style={styles.lines}>
          <V2Text variant="h4" color="textOnDark" numberOfLines={1}>
            {b.listing.title}
          </V2Text>
          <V2Text variant="body12Medium" color="mutedOnDark" numberOfLines={1}>
            {subtitle}
          </V2Text>
        </View>
        <View style={styles.details}>
          <V2Text variant="body12Bold" color="dark">
            Details
          </V2Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { height: v2Bookings.heroHeight, borderRadius: v2Radii.photo, overflow: 'hidden', backgroundColor: v2Colors.darkRaised },
  pressed: { opacity: v2Opacity.pressed },
  flex: { flex: 1 },
  pills: {
    position: 'absolute',
    top: v2Space.photoInset,
    left: v2Space.photoInset,
    right: v2Space.photoInset,
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.photoPillGap,
  },
  bottom: {
    position: 'absolute',
    left: v2Space.photoInset,
    right: v2Space.photoInset,
    bottom: v2Space.photoInset,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: v2Space.photoBesideGap,
  },
  lines: { flex: 1, gap: v2Space.photoTextGap },
  details: {
    paddingHorizontal: v2Bookings.detailsX,
    paddingVertical: v2Bookings.detailsY,
    borderRadius: v2Radii.tile,
    backgroundColor: v2Colors.lime,
  },
});
