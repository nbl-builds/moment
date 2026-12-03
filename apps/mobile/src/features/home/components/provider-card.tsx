import { v2Colors, v2Home, v2Opacity, v2Radii } from '@moment/shared';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { Pill, V2Text, type PillVariant } from '@/components/v2';

export interface ProviderCardProps {
  image: string | null;
  name: string;
  subtitle: string;
  price: string | null;
  rating: string | null;
  pill: { label: string; variant: PillVariant };
  onPress: () => void;
}

/**
 * Popular near you card (1988:3935): 248 wide, 150pt photo with the provider
 * pill and a white rating chip, then name, subtitle and "From" price.
 */
export function ProviderCard({ image, name, subtitle, price, rating, pill, onPress }: ProviderCardProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[name, pill.label, subtitle, rating ? `rated ${rating}` : null, price].filter(Boolean).join(', ')}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.photo}>
        {image ? <Image source={image} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
        <Pill label={pill.label} variant={pill.variant} style={styles.pill} />
        {rating ? (
          <View style={styles.rating}>
            <Icon name="v2-star-solid" size={v2Home.star} v2Color="orange" />
            <V2Text variant="body12Bold" color="dark">
              {rating}
            </V2Text>
          </View>
        ) : null}
      </View>
      <View style={styles.body}>
        <V2Text variant="body16Bold" color="dark" numberOfLines={1}>
          {name}
        </V2Text>
        <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
          {subtitle}
        </V2Text>
        {price ? (
          <V2Text variant="body14Bold" color="dark" numberOfLines={1}>
            {price}
          </V2Text>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { width: v2Home.popularWidth, borderRadius: v2Radii.card, overflow: 'hidden', backgroundColor: v2Colors.card },
  pressed: { opacity: v2Opacity.pressed },
  photo: { height: v2Home.popularPhoto, backgroundColor: v2Colors.bg },
  pill: { position: 'absolute', top: v2Home.popularInset, left: v2Home.popularInset },
  rating: {
    position: 'absolute',
    top: v2Home.popularInset,
    right: v2Home.popularInset,
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Home.textGap,
    paddingHorizontal: v2Home.ratingX,
    paddingVertical: v2Home.ratingY,
    borderRadius: v2Home.ratingRadius,
    backgroundColor: v2Colors.card,
  },
  body: { padding: v2Home.popularPadding, gap: v2Home.cardTextGap },
});
