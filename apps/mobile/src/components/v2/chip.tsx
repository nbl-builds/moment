import { v2Colors, v2Opacity, v2Search, v2MenuExtras } from '@moment/shared';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { V2Text } from './text';

export interface ChipProps {
  label: string;
  onPress: () => void;
  /** Dark with a lime label (Filters category and rating chips 2003:3331, quick filters when on). */
  selected?: boolean;
  /** Fill when not selected: `card` (white, on grey screens: Recent 2003:2964) or `bg` (grey, inside white cards: 2003:3335). */
  fill?: 'card' | 'bg';
  /** Content before the label (the "Filters" chip's icon, 2003:3045). */
  leading?: ReactNode;
  /** Label colour override (the dark "Filters · 2" chip has a white label). */
  labelColor?: 'textOnDark';
  /** Toggle chips read as checkboxes; plain chips (Recent) as buttons. */
  role?: 'button' | 'checkbox';
  /** sm: Bold 12, 12 / 8 padding (Get help topics 2016:2598, Feedback topics 2016:2670). */
  size?: 'md' | 'sm';
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * v2 tap chip (Search and filters 2003:2918): Bold 14, 14 / 10 padding,
 * radius 20. White or grey when off, dark with a lime label when on.
 */
export function Chip({ label, onPress, selected = false, fill = 'card', leading, labelColor, role = 'button', size = 'md', accessibilityLabel, style }: ChipProps) {
  const dark = selected || labelColor === 'textOnDark';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={role}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={role === 'checkbox' ? { checked: selected } : undefined}
      style={({ pressed }) => [
        styles.chip,
        size === 'sm' && styles.sm,
        { backgroundColor: dark ? v2Colors.dark : v2Colors[fill] },
        pressed && styles.pressed,
        style,
      ]}
    >
      {leading}
      <V2Text variant={size === 'sm' ? 'body12Bold' : 'body14Bold'} color={labelColor ?? (selected ? 'lime' : 'dark')} numberOfLines={1}>
        {label}
      </V2Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: v2Search.chipIconGap,
    paddingHorizontal: v2Search.chipX,
    paddingVertical: v2Search.chipY,
    borderRadius: v2Search.chipRadius,
  },
  sm: { paddingHorizontal: v2MenuExtras.chipX, paddingVertical: v2MenuExtras.chipY },
  pressed: { opacity: v2Opacity.pressed },
});
