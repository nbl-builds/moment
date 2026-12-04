import { v2Colors, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

const SIZES = {
  md: { w: v2Sizes.toggleWidth, h: v2Sizes.toggleHeight, knob: v2Sizes.toggleKnob },
  sm: { w: v2Sizes.toggleWidthSm, h: v2Sizes.toggleHeightSm, knob: v2Sizes.toggleKnobSm },
} as const;

export interface ToggleProps {
  value: boolean;
  onChange: (value: boolean) => void;
  accessibilityLabel: string;
  disabled?: boolean;
  /** md 52 x 32 (default); sm 48 x 28 (Create group 3). */
  size?: 'md' | 'sm';
}

/**
 * v2 toggle (Privacy and sharing 2015:2876): 52 x 32 track, 26pt knob inset 3.
 * Off: light grey track, white knob on the left. On: dark track, lime knob on the right.
 */
export function Toggle({ value, onChange, accessibilityLabel, disabled, size = 'md' }: ToggleProps) {
  const dims = SIZES[size];
  const travel = dims.w - dims.knob - v2Space.toggleInset * 2;
  const reduceMotion = useReducedMotion();
  const on = useSharedValue(value ? 1 : 0);

  useEffect(() => {
    on.set(reduceMotion ? (value ? 1 : 0) : withTiming(value ? 1 : 0, { duration: 160 }));
  }, [value, on, reduceMotion]);

  const track = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(on.get(), [0, 1], [v2Colors.mutedOnDark, v2Colors.dark]),
  }));
  const knob = useAnimatedStyle(() => ({
    transform: [{ translateX: on.get() * travel }],
    backgroundColor: interpolateColor(on.get(), [0, 1], [v2Colors.card, v2Colors.lime]),
  }));

  return (
    <Pressable
      onPress={() => onChange(!value)}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
    >
      <Animated.View style={[styles.track, { width: dims.w, height: dims.h }, track]}>
        <Animated.View style={[styles.knob, { width: dims.knob, height: dims.knob }, knob]} />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    borderRadius: v2Radii.toggle,
    padding: v2Space.toggleInset,
  },
  knob: {
    borderRadius: v2Radii.round,
  },
});
