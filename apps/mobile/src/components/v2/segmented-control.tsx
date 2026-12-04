import { v2Colors, v2Radii, v2Sizes, v2Space, type V2ColorToken } from '@moment/shared';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { V2Text } from './text';

export interface SegmentedControlProps<T extends string> {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /**
   * light: white container, dark active segment with a lime label (Bookings 1995:3340, Groups 1969:3874).
   * dark: dark container, lime active segment (Offers 2015:2768).
   */
  tone?: 'light' | 'dark';
  /** md 52 tall (default); sm 48 tall (Split payment 1974:4167). */
  size?: 'md' | 'sm';
  style?: StyleProp<ViewStyle>;
}

const TONE: Record<
  'light' | 'dark',
  {
    box: V2ColorToken;
    active: V2ColorToken;
    activeLabel: V2ColorToken;
    label: V2ColorToken;
  }
> = {
  light: { box: 'card', active: 'dark', activeLabel: 'lime', label: 'muted' },
  dark: {
    box: 'dark',
    active: 'lime',
    activeLabel: 'dark',
    label: 'textOnDark',
  },
};

/** v2 segmented control: 52 tall, radius 26, 4pt padding and gap, Bold 14 labels. */
export function SegmentedControl<T extends string>({ options, value, onChange, tone = 'light', size = 'md', style }: SegmentedControlProps<T>) {
  const t = TONE[tone];
  return (
    <View style={[styles.box, size === 'sm' && styles.boxSm, { backgroundColor: v2Colors[t.box] }, style]} accessibilityRole="tablist">
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="tab"
            accessibilityLabel={o.label}
            accessibilityState={{ selected: active }}
            style={[styles.segment, active && { backgroundColor: v2Colors[t.active] }]}
          >
            <V2Text variant="body14Bold" color={active ? t.activeLabel : t.label} numberOfLines={1}>
              {o.label}
            </V2Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    flexDirection: 'row',
    height: v2Sizes.segmented,
    padding: v2Space.segment,
    gap: v2Space.segment,
    borderRadius: v2Sizes.segmented / 2,
  },
  boxSm: { height: v2Sizes.segmentedSm, borderRadius: v2Sizes.segmentedSm / 2 },
  segment: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: v2Radii.card,
  },
});
