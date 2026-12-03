import { v2Colors, v2Opacity, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { V2Text } from './text';

const BORDER = v2Sizes.border;

/**
 * Radio circle. Selected: lime with a dark dot (Suggest to a group sheet,
 * 1977:4265; the Payment sheet's dark-on-dark version is not used because it
 * disappears on a selected row). Unselected: white with a grey ring.
 */
export function Radio({ selected, size = 'md' }: { selected: boolean; size?: 'sm' | 'md' }) {
  const d = size === 'sm' ? v2Sizes.radioSm : v2Sizes.radio;
  const dot = Math.round((v2Sizes.radioDot * d) / v2Sizes.radio);
  return (
    <View style={[styles.radio, { width: d, height: d }, selected ? styles.radioOn : styles.radioOff]}>
      {selected ? (
        <View
          style={{
            width: dot,
            height: dot,
            borderRadius: dot / 2,
            backgroundColor: v2Colors.dark,
          }}
        />
      ) : null}
    </View>
  );
}

export interface RadioRowProps {
  title: string;
  subtitle?: string;
  selected: boolean;
  onPress: () => void;
  /** Leading element; pass a function to style it for the selected (dark) row. */
  leading?: ReactNode | ((selected: boolean) => ReactNode);
  radioSize?: 'sm' | 'md';
  style?: StyleProp<ViewStyle>;
}

/**
 * v2 radio option row (Payment method 1994:4182, Suggest to a group 1977:4265):
 * radius 18, 14 / 12 padding. Selected rows turn dark with white text.
 */
export function RadioRow({ title, subtitle, selected, onPress, leading, radioSize = 'md', style }: RadioRowProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      accessibilityState={{ selected }}
      style={({ pressed }) => [styles.row, { backgroundColor: selected ? v2Colors.dark : v2Colors.bg }, pressed && styles.pressed, style]}
    >
      {typeof leading === 'function' ? leading(selected) : leading}
      <View style={styles.text}>
        <V2Text variant="body15Bold" color={selected ? 'textOnDark' : 'dark'} numberOfLines={1}>
          {title}
        </V2Text>
        {subtitle ? (
          <V2Text variant="body12Medium" color={selected ? 'mutedOnDark' : 'muted'} numberOfLines={1}>
            {subtitle}
          </V2Text>
        ) : null}
      </View>
      <Radio selected={selected} size={radioSize} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.rowGap,
    paddingHorizontal: v2Space.optionX,
    paddingVertical: v2Space.optionY,
    borderRadius: v2Radii.row,
  },
  text: { flex: 1, gap: v2Space.lineGap },
  radio: {
    borderRadius: v2Radii.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { backgroundColor: v2Colors.lime },
  radioOff: {
    backgroundColor: v2Colors.card,
    borderWidth: BORDER,
    borderColor: v2Colors.subtle,
  },
  pressed: { opacity: v2Opacity.pressed },
});
