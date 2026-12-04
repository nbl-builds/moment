import { v2Colors, v2Home, v2Opacity, v2Quiz, v2Space } from '@moment/shared';
import { Pressable, ScrollView, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { V2Text } from './text';

export interface FilterChip<T extends string> {
  value: T;
  label: string;
}

export interface FilterChipsProps<T extends string> {
  chips: readonly FilterChip<T>[];
  value: T;
  onChange: (value: T) => void;
  accessibilityLabel: string;
  /** compact: 14 / 8 padding (All 16 types 1983:3667). */
  size?: 'default' | 'compact';
  style?: StyleProp<ViewStyle>;
}

/**
 * v2 filter chips (See all 1989:3606): Bold 14, 16 / 9 padding, radius 18,
 * 8 apart. The chosen chip is dark with a lime label, the others white.
 * Scrolls sideways from the page margin when the row is wider than the screen.
 */
export function FilterChips<T extends string>({ chips, value, onChange, accessibilityLabel, size = 'default', style }: FilterChipsProps<T>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
      style={[styles.scroll, style]}
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
    >
      {chips.map((chip) => {
        const selected = chip.value === value;
        return (
          <Pressable
            key={chip.value}
            onPress={() => onChange(chip.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            style={({ pressed }) => [styles.chip, size === 'compact' && styles.compact, selected ? styles.chipOn : styles.chipOff, pressed && styles.pressed]}
          >
            <V2Text variant="body14Bold" color={selected ? 'lime' : 'dark'}>
              {chip.label}
            </V2Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // Full-bleed: the row scrolls under the page margins.
  scroll: { flexGrow: 0, marginHorizontal: -v2Space.screenX },
  row: { gap: v2Home.chipGap, paddingHorizontal: v2Space.screenX },
  chip: { paddingHorizontal: v2Home.chipX, paddingVertical: v2Home.chipY, borderRadius: v2Home.chipRadius },
  compact: { paddingHorizontal: v2Quiz.filterX, paddingVertical: v2Quiz.filterY },
  chipOn: { backgroundColor: v2Colors.dark },
  chipOff: { backgroundColor: v2Colors.card },
  pressed: { opacity: v2Opacity.pressed },
});
