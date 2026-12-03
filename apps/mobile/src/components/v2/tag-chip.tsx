import { v2Colors, v2Listing, v2Opacity } from '@moment/shared';
import { Pressable, StyleSheet } from 'react-native';
import { V2Text } from './text';

export interface TagChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  /**
   * soft: chosen chip soft lime (Services categories 1990:3754).
   * dark: chosen chip dark with "✓" and a lime label (review tags 1991:3877).
   */
  tone?: 'soft' | 'dark';
  /** Fill when not chosen: white on grey pages, grey on white cards. */
  fill?: 'card' | 'bg';
  accessibilityRole?: 'button' | 'tab' | 'checkbox';
}

/** Small v2 chip: Bold 12, 14 / 8 padding, radius 16. */
export function TagChip({ label, selected, onPress, tone = 'soft', fill = 'card', accessibilityRole = 'button' }: TagChipProps) {
  const dark = selected && tone === 'dark';
  const background = selected ? (dark ? v2Colors.dark : v2Colors.limeSoft) : v2Colors[fill];
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={accessibilityRole}
      accessibilityState={accessibilityRole === 'checkbox' ? { checked: selected } : { selected }}
      accessibilityLabel={label}
      style={({ pressed }) => [styles.chip, { backgroundColor: background }, pressed && styles.pressed]}
    >
      <V2Text variant="body12Bold" color={dark ? 'lime' : 'dark'}>
        {dark ? `✓ ${label}` : label}
      </V2Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: { paddingHorizontal: v2Listing.chipX, paddingVertical: v2Listing.chipY, borderRadius: v2Listing.chipRadius },
  pressed: { opacity: v2Opacity.pressed },
});
