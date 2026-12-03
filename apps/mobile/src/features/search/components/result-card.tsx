import { v2Colors, v2Home, v2Opacity, v2Radii, v2Search, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { HeartCircle, V2Text } from '@/components/v2';

export interface ResultCardProps {
  image: string | null;
  title: string;
  subtitle: string;
  rating: string | null;
  /** Dark pill beside the rating ("1.2 km"). */
  distance: string | null;
  price: string | null;
  saved: boolean;
  onPress: () => void;
  onToggleSaved: () => void;
}

/**
 * Search result (2003:3066): white card, radius 22, 150pt photo with a white
 * rating chip, a dark distance pill and a heart; then title, "Business · Shop"
 * and the price with "from".
 */
export function ResultCard({ image, title, subtitle, rating, distance, price, saved, onPress, onToggleSaved }: ResultCardProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle, rating ? `rated ${rating}` : null, distance, price ? `from ${price}` : null].filter(Boolean).join(', ')}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.photo}>
        {image ? <Image source={image} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
        <View style={styles.chips}>
          {rating ? (
            <View style={styles.rating}>
              <Icon name="v2-star-solid" size={v2Search.ratingStar} v2Color="orange" />
              <V2Text variant="body12Bold" color="dark">
                {rating}
              </V2Text>
            </View>
          ) : null}
          {distance ? (
            <View style={styles.pill}>
              <V2Text variant="body12Bold" color="textOnDark">
                {distance}
              </V2Text>
            </View>
          ) : null}
        </View>
        <Pressable
          onPress={onToggleSaved}
          hitSlop={6}
          accessibilityRole="button"
          accessibilityLabel={saved ? `Saved. Change lists for ${title}` : `Save ${title}`}
          style={({ pressed }) => [styles.heart, pressed && styles.pressed]}
        >
          <HeartCircle saved={saved} />
        </Pressable>
      </View>
      <View style={styles.body}>
        <View style={styles.text}>
          <V2Text variant="body16Bold" color="dark" numberOfLines={1}>
            {title}
          </V2Text>
          <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
            {subtitle}
          </V2Text>
        </View>
        {price ? (
          <View style={styles.price}>
            <V2Text variant="body15Bold" color="dark">
              {price}
            </V2Text>
            <V2Text variant="body12Medium" color="muted">
              from
            </V2Text>
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: v2Radii.card, overflow: 'hidden', backgroundColor: v2Colors.card },
  pressed: { opacity: v2Opacity.pressed },
  photo: { height: v2Search.resultPhoto, backgroundColor: v2Colors.bg },
  chips: {
    position: 'absolute',
    top: v2Search.resultInset,
    left: v2Search.resultInset,
    flexDirection: 'row',
    gap: v2Space.photoPillGap,
  },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Home.textGap,
    paddingHorizontal: v2Search.ratingX,
    paddingVertical: v2Search.ratingY,
    borderRadius: v2Search.ratingRadius,
    backgroundColor: v2Colors.card,
  },
  pill: {
    paddingHorizontal: v2Search.pillX,
    paddingVertical: v2Search.pillY,
    borderRadius: v2Radii.pill,
    backgroundColor: v2Colors.dark,
  },
  heart: { position: 'absolute', top: v2Search.resultInset, right: v2Search.resultInset },
  body: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.rowGap,
    paddingHorizontal: v2Search.resultX,
    paddingVertical: v2Search.resultY,
  },
  text: { flex: 1, gap: v2Space.lineGap },
  price: { alignItems: 'flex-end' },
});
