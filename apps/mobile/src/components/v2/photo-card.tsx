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
  /** More pills after it, 6pt apart ("Company", Group Trips See all 1989:3940). */
  extraPills?: { label: string; variant?: PillVariant }[];
  /** `beside`: the price sits at the right of the title block (Group Trips See all 1989:3945). */
  priceLayout?: 'below' | 'beside';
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
export function PhotoCard({
  image,
  title,
  subtitle,
  price,
  pill,
  extraPills,
  priceLayout = 'below',
  size = 'default',
  width = 300,
  height = 210,
  onPress,
  style,
}: PhotoCardProps) {
  const hero = size === 'hero';
  const beside = priceLayout === 'beside' && Boolean(price);
  const pills = [...(pill ? [pill] : []), ...(extraPills ?? [])];
  const body = (
    <>
      <Image source={image} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} />
      <LinearGradient colors={SCRIM_COLORS} locations={SCRIM_LOCATIONS} style={StyleSheet.absoluteFill} pointerEvents="none" />
      {pills.length ? (
        <View style={styles.pills}>
          {pills.map((p, i) => (
            <Pill key={`${p.label}-${i}`} label={p.label} variant={p.variant ?? (i === 0 ? 'lime' : 'card')} />
          ))}
        </View>
      ) : null}
      <View style={[styles.text, beside && styles.textBeside]}>
        <View style={[styles.lines, beside && styles.linesBeside]}>
          <V2Text variant={hero ? 'h3' : 'h4'} color="textOnDark" numberOfLines={1}>
            {title}
          </V2Text>
          {subtitle ? (
            <V2Text variant="body12Medium" color="mutedOnDark" numberOfLines={1}>
              {subtitle}
            </V2Text>
          ) : null}
          {price && !beside ? (
            <V2Text variant="body14Bold" color="lime" numberOfLines={1}>
              {price}
            </V2Text>
          ) : null}
        </View>
        {beside ? (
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
  pills: {
    position: 'absolute',
    top: v2Space.photoInset,
    left: v2Space.photoInset,
    right: v2Space.photoInset,
    flexDirection: 'row',
    gap: v2Space.photoPillGap,
  },
  text: {
    position: 'absolute',
    left: v2Space.photoInset,
    right: v2Space.photoInset,
    bottom: v2Space.photoInset,
  },
  lines: { gap: v2Space.photoTextGap },
  // Group Trips See all: title block and price side by side, 10 apart, bottom-aligned; 3pt line gap.
  textBeside: { flexDirection: 'row', alignItems: 'flex-end', gap: v2Space.photoBesideGap },
  linesBeside: { flex: 1, gap: v2Space.photoBesideLineGap },
  pressed: { opacity: v2Opacity.pressed },
});
