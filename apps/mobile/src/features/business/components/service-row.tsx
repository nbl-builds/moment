import { v2Colors, v2Listing, v2Opacity } from '@moment/shared';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { V2Text } from '@/components/v2';
import { api } from '@/lib/api';

const L = v2Listing;

export interface ServiceRowProps {
  title: string;
  photo: string | null | undefined;
  /** "45 min · 2,600+ bookings", "Hair · 45 min", "3 hrs · at your home". */
  meta: string;
  price: string;
  /** Services: the add button (dark "+" or lime "✓"); other listings open on tap. */
  inCart?: boolean;
  onToggleCart?: () => void;
  onPress?: () => void;
}

/** A service or listing row (Service/Stylish haircut 1990:3649). */
export function ServiceRow({ title, photo, meta, price, inCart = false, onToggleCart, onPress }: ServiceRowProps) {
  const uri = api.media.url(photo);
  const press = onPress ?? onToggleCart;
  return (
    <Pressable
      onPress={press}
      disabled={!press}
      accessibilityRole={onToggleCart ? 'checkbox' : 'button'}
      accessibilityState={onToggleCart ? { checked: inCart } : undefined}
      accessibilityLabel={`${title}, ${meta}, ${price}${onToggleCart ? (inCart ? ', added' : ', tap to add') : ''}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.photo}>{uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} /> : null}</View>
      <View style={styles.text}>
        <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
          {title}
        </V2Text>
        {meta ? (
          <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
            {meta}
          </V2Text>
        ) : null}
        <V2Text variant="body14Bold" color="dark">
          {price}
        </V2Text>
      </View>
      {onToggleCart ? (
        <Pressable
          onPress={onToggleCart}
          hitSlop={8}
          accessible={false}
          style={({ pressed }) => [styles.add, { backgroundColor: inCart ? v2Colors.lime : v2Colors.dark }, pressed && styles.pressed]}
        >
          <V2Text variant="body16Bold" color={inCart ? 'dark' : 'lime'}>
            {inCart ? '✓' : '+'}
          </V2Text>
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: L.rowGap, padding: L.rowPadding, borderRadius: L.rowRadius, backgroundColor: v2Colors.card },
  photo: { width: L.rowPhoto, height: L.rowPhoto, borderRadius: L.rowPhotoRadius, overflow: 'hidden', backgroundColor: v2Colors.bg },
  text: { flex: 1, gap: L.rowLineGap },
  add: { width: L.addButton, height: L.addButton, borderRadius: L.addButton / 2, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: v2Opacity.pressed },
});
