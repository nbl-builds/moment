import { v2Colors, v2Opacity, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Card } from './card';
import { V2Text } from './text';

export interface ListRowProps {
  title: string;
  subtitle?: string;
  /** Leading element. Use `ListRowTile` for the grey 44 x 32 label tile (Figma 2015:2593). */
  leading?: ReactNode;
  /** Trailing element (a Pill, a price, a "⋯" button). */
  trailing?: ReactNode;
  /** Shows a › at the end (navigation rows). */
  chevron?: boolean;
  onPress?: () => void;
  /** Spoken label when it should say more than the title ("Notifications, 3 unread"). */
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** v2 list row: 8 / 10 padding, 12pt gap, Bold 15 title and Medium 12 muted subtitle (Figma 2015:2592). */
export function ListRow({ title, subtitle, leading, trailing, chevron, onPress, accessibilityLabel, style }: ListRowProps) {
  const content = (
    <>
      {leading}
      <View style={styles.text}>
        <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
          {title}
        </V2Text>
        {subtitle ? (
          <V2Text variant="body12Medium" color="muted" numberOfLines={2}>
            {subtitle}
          </V2Text>
        ) : null}
      </View>
      {trailing}
      {chevron ? (
        <V2Text variant="h3" color="dark" accessible={false}>
          ›
        </V2Text>
      ) : null}
    </>
  );
  if (!onPress) return <View style={[styles.row, style]}>{content}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? title} style={({ pressed }) => [styles.row, pressed && styles.pressed, style]}>
      {content}
    </Pressable>
  );
}

/**
 * Grey 44 x 32 tile with a short Bold 12 label ("VISA", "JAZZ"). `dark`: lime on
 * dark (1993:3688). `lime`: dark on lime, for a selected radio row (1994:4182).
 */
export function ListRowTile({ label, dark, lime }: { label: string; dark?: boolean; lime?: boolean }) {
  const fill = lime ? v2Colors.lime : dark ? v2Colors.dark : v2Colors.bg;
  return (
    <View style={[styles.tile, { backgroundColor: fill }]}>
      <V2Text variant="body12Bold" color={dark && !lime ? 'lime' : 'dark'} numberOfLines={1}>
        {label}
      </V2Text>
    </View>
  );
}

/** White card holding rows (8 / 6 padding, radius 22: Figma 2015:2591). */
export function ListCard({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <Card padding={0} style={[styles.listCard, style]}>
      {children}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.rowGap,
    paddingHorizontal: v2Space.rowX,
    paddingVertical: v2Space.rowY,
    borderRadius: v2Radii.tile,
  },
  text: { flex: 1, gap: v2Space.lineGap },
  pressed: { opacity: v2Opacity.pressed },
  tile: {
    width: v2Sizes.rowTileWidth,
    height: v2Sizes.rowTileHeight,
    borderRadius: v2Radii.tileSm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listCard: { paddingHorizontal: v2Space.listCardX, paddingVertical: v2Space.listCardY, gap: 0 },
});
