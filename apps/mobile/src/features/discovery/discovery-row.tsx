import { v2Colors, v2Home, v2Opacity, v2Radii } from '@moment/shared';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { Pill, V2Text, type PillVariant } from '@/components/v2';

export interface DiscoveryRowProps {
  /** Photo URL (already resolved with `api.media.url`). */
  image: string | null;
  /** `avatar`: a 64pt circle (Top pros 1989:3803); `photo`: a 72pt rounded square (default). */
  imageShape?: 'photo' | 'avatar';
  title: string;
  subtitle?: string | null;
  /** Star rating line: "★ 4.8 · Rs 2,500". Without a rating only the price shows. */
  rating?: string | null;
  price?: string | null;
  pill?: { label: string; variant: PillVariant } | null;
  onPress: () => void;
}

/**
 * v2 list row (Just for you 1988:4028, See all lists 1989:3652): white,
 * radius 20, 10 padding, photo, three lines (Bold 15 title, muted 12
 * subtitle, rating and price or price alone) and a pill at the right.
 */
export function DiscoveryRow({ image, imageShape = 'photo', title, subtitle, rating, price, pill, onPress }: DiscoveryRowProps) {
  const avatar = imageShape === 'avatar';
  const label = [title, subtitle, rating ? `rated ${rating}` : null, price, pill?.label].filter(Boolean).join(', ');
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={avatar ? styles.avatar : styles.photo}>
        {image ? <Image source={image} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
      </View>
      <View style={styles.text}>
        <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
          {title}
        </V2Text>
        {subtitle ? (
          <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
            {subtitle}
          </V2Text>
        ) : null}
        {rating || price ? (
          <View style={styles.meta}>
            {rating ? (
              <>
                <Icon name="v2-star-solid" size={v2Home.star} v2Color="orange" />
                <V2Text variant="body12Bold" color="dark">
                  {rating}
                </V2Text>
              </>
            ) : null}
            {price ? (
              <V2Text variant="body14Bold" color="dark" numberOfLines={1} style={styles.price}>
                {rating ? `· ${price}` : price}
              </V2Text>
            ) : null}
          </View>
        ) : null}
      </View>
      {pill ? <Pill label={pill.label} variant={pill.variant} style={styles.pill} /> : null}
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
  avatar: {
    width: v2Home.avatar,
    height: v2Home.avatar,
    borderRadius: v2Radii.round,
    overflow: 'hidden',
    backgroundColor: v2Colors.bg,
  },
  text: { flex: 1, gap: v2Home.cardTextGap },
  meta: { flexDirection: 'row', alignItems: 'center', gap: v2Home.textGap },
  price: { flexShrink: 1 },
  pill: { alignSelf: 'center' },
});
