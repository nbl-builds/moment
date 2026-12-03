import { v2Bookings, v2Colors, v2Opacity } from '@moment/shared';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { BottomSheet, Button, Radio, V2Text } from '@/components/v2';
import { filterOptions, type BookingsFilter, type BookingsSegment } from '../labels';

interface FilterSheetProps {
  visible: boolean;
  segment: BookingsSegment;
  value: BookingsFilter;
  onApply: (filter: BookingsFilter) => void;
  onClose: () => void;
}

/** Filter bookings (1995:3470): one choice; the picked row turns dark. "Show results" applies it. */
export function FilterSheet({ visible, segment, value, onApply, onClose }: FilterSheetProps) {
  const [picked, setPicked] = useState(value);
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setPicked(value);
  }
  return (
    <BottomSheet visible={visible} onRequestClose={onClose} title="Filter bookings" footer={<Button label="Show results" onPress={() => onApply(picked)} />}>
      <View style={styles.options} accessibilityRole="radiogroup">
        {filterOptions(segment).map((o) => {
          const on = o.value === picked;
          return (
            <Pressable
              key={o.value}
              onPress={() => setPicked(o.value)}
              accessibilityRole="radio"
              accessibilityLabel={o.label}
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [styles.option, { backgroundColor: on ? v2Colors.dark : v2Colors.bg }, pressed && styles.pressed]}
            >
              <V2Text variant="body15Bold" color={on ? 'textOnDark' : 'dark'} style={styles.flex}>
                {o.label}
              </V2Text>
              <Radio selected={on} size="sm" />
            </Pressable>
          );
        })}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  options: { gap: v2Bookings.optionGap },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Bookings.gap,
    padding: v2Bookings.optionPadding,
    borderRadius: v2Bookings.optionRadius,
  },
  flex: { flex: 1 },
  pressed: { opacity: v2Opacity.pressed },
});
