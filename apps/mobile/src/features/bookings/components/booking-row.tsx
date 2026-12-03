import { v2Colors, v2Home, v2Opacity } from '@moment/shared';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { Pill, UnreadDot, V2Text } from '@/components/v2';
import { api } from '@/lib/api';
import { rowMeta, rowPhoto, rowPill } from '../labels';
import type { BookingRow as Booking } from '../queries';

/**
 * A booking in the Bookings list (1995:3452): white row, radius 20, 72pt
 * photo, status pill, title, "Wed 28 Jan · Zen Spa" and a ›. An orange dot by
 * the › when the provider sent a message you haven't read (not in Figma).
 */
export function BookingRow({ booking: b, unread, onPress }: { booking: Booking; unread: boolean; onPress: () => void }) {
  const pill = rowPill(b);
  const meta = rowMeta(b);
  const photo = api.media.url(rowPhoto(b));
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${b.listing.title}, ${pill.label}, ${meta}${unread ? ', new messages' : ''}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.photo}>{photo ? <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}</View>
      <View style={styles.text}>
        <Pill label={pill.label} variant={pill.variant} />
        <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
          {b.listing.title}
        </V2Text>
        <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
          {meta}
        </V2Text>
      </View>
      {unread ? <UnreadDot /> : null}
      <V2Text variant="h3" color="muted" accessible={false}>
        ›
      </V2Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Home.headerToContent,
    padding: v2Home.rowPadding,
    borderRadius: v2Home.rowRadius,
    backgroundColor: v2Colors.card,
  },
  pressed: { opacity: v2Opacity.pressed },
  photo: {
    width: v2Home.rowPhoto,
    height: v2Home.rowPhoto,
    borderRadius: v2Home.rowPhotoRadius,
    overflow: 'hidden',
    backgroundColor: v2Colors.bg,
  },
  text: { flex: 1, gap: v2Home.textGap },
});
