import { v2Colors, v2Opacity, v2Radii, v2Scrim, v2Space, withAlpha } from '@moment/shared';
import { Image, type ImageSource } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import { Pill, type PillVariant } from './pill';
import { V2Text } from './text';

const SCRIM_COLORS = v2Scrim.colors.map((a) => withAlpha(v2Colors.dark, a)) as [string, string, ...string[]];
const SCRIM_LOCATIONS = [...v2Scrim.locations] as [number, number, ...number[]];

export interface PhotoCardProps {
  image: ImageSource | number;
  title: string;
  subtitle?: string;
  /** Lime Bold 14 line under the subtitle ("Rs 24,000 / person"). */
  price?: string;
  /** Pill in the top-left corner ("6 seats left"). */
  pill?: { label: string; variant?: PillVariant };
  /** default: Home Group Trips card (300 x 210, H4 title). hero: group cover (H3 title). */
  size?: 'default' | 'hero';
  width?: DimensionValue;
  height?: number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * v2 full-bleed photo card (Home Group Trips 1988:3775): radius 24, a dark
 * gradient scrim (0% → 10% at 35% → 92%), a pill top-left and white text
 * bottom-left, inset 14.
 */
export function PhotoCard({ image, title, subtitle, price, pill, size = 'default', width = 300, height = 210, onPress, style }: PhotoCardProps) {
  const hero = size === 'hero';
  const body = (
    <>
      <Image source={image} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
      <LinearGradient colors={SCRIM_COLORS} locations={SCRIM_LOCATIONS} style={StyleSheet.absoluteFill} pointerEvents="none" />
      {pill ? <Pill label={pill.label} variant={pill.variant ?? 'lime'} style={styles.pill} /> : null}
      <View style={styles.text}>
        <V2Text variant={hero ? 'h3' : 'h4'} color="textOnDark" numberOfLines={1}>
          {title}
        </V2Text>
        {subtitle ? (
          <V2Text variant="body12Medium" color="mutedOnDark" numberOfLines={1}>
            {subtitle}
          </V2Text>
        ) : null}
        {price ? (
          <V2Text variant="body14Bold" color="lime" numberOfLines={1}>
            {price}
          </V2Text>
        ) : null}
      </View>
    </>
  );
  const frame: StyleProp<ViewStyle> = [styles.card, { width, height }, style];

  if (!onPress) return <View style={frame}>{body}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={title} style={({ pressed }) => [frame, pressed && styles.pressed]}>
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: v2Radii.photo,
    overflow: 'hidden',
    backgroundColor: v2Colors.darkRaised,
  },
  pill: {
    position: 'absolute',
    top: v2Space.photoInset,
    left: v2Space.photoInset,
  },
  text: {
    position: 'absolute',
    left: v2Space.photoInset,
    right: v2Space.photoInset,
    bottom: v2Space.photoInset,
    gap: v2Space.photoTextGap,
  },
  pressed: { opacity: v2Opacity.pressed },
});
