import { v2Colors, v2Radii, v2Search } from '@moment/shared';
import { useEffect, useRef } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

const KNOB = v2Search.sliderKnob;

export interface SliderProps {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  /** Read out by screen readers, e.g. "Distance". */
  accessibilityLabel: string;
  /** e.g. "Within 5 km". */
  accessibilityValueText: string;
}

const clamp01 = (n: number) => {
  'worklet';
  return Math.min(1, Math.max(0, n));
};

/**
 * v2 slider (Filters Distance / Price 2003:3378): 6pt grey track, dark fill,
 * 24pt lime knob with a 3pt dark ring. Drag or tap the track; reports stepped
 * values. Adjustable with VoiceOver / TalkBack (swipe up or down).
 */
export function Slider({ value, min, max, step, onChange, accessibilityLabel, accessibilityValueText }: SliderProps) {
  const width = useSharedValue(0);
  const progress = useSharedValue((value - min) / (max - min));
  const lastEmitted = useRef(value);

  // Follow outside changes (Reset, quick chips).
  useEffect(() => {
    lastEmitted.current = value;
    progress.set((value - min) / (max - min));
  }, [value, min, max, progress]);

  const emit = (p: number) => {
    const stepped = min + Math.round((p * (max - min)) / step) * step;
    const next = Math.min(max, Math.max(min, stepped));
    if (next !== lastEmitted.current) {
      lastEmitted.current = next;
      onChange(next);
    }
  };

  // The knob's centre travels from half a knob in from each end.
  const moveTo = (x: number) => {
    'worklet';
    const travel = width.get() - KNOB;
    if (travel <= 0) return;
    const p = clamp01((x - KNOB / 2) / travel);
    progress.set(p);
    scheduleOnRN(emit, p);
  };

  const pan = usePanGesture({
    activeOffsetX: [-4, 4],
    failOffsetY: [-10, 10],
    onUpdate: (e) => {
      'worklet';
      moveTo(e.x);
    },
  });
  const tap = useTapGesture({
    onActivate: (e) => {
      'worklet';
      moveTo(e.x);
    },
  });
  const gesture = useCompetingGestures(pan, tap);

  const fillStyle = useAnimatedStyle(() => ({ width: KNOB / 2 + progress.get() * (width.get() - KNOB) }));
  const knobStyle = useAnimatedStyle(() => ({ transform: [{ translateX: progress.get() * (width.get() - KNOB) }] }));

  const nudge = (direction: 1 | -1) => {
    const next = Math.min(max, Math.max(min, value + direction * step));
    if (next !== value) onChange(next);
  };

  return (
    <GestureDetector gesture={gesture}>
      <View
        style={styles.row}
        onLayout={(e: LayoutChangeEvent) => width.set(e.nativeEvent.layout.width)}
        accessible
        accessibilityRole="adjustable"
        accessibilityLabel={accessibilityLabel}
        accessibilityValue={{ text: accessibilityValueText }}
        accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
        onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === 'increment' ? 1 : -1)}
      >
        <View style={styles.track} />
        <Animated.View style={[styles.fill, fillStyle]} />
        <Animated.View style={[styles.knob, knobStyle]} />
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  row: { height: v2Search.sliderHeight, justifyContent: 'center' },
  track: { height: v2Search.sliderTrack, borderRadius: v2Search.sliderTrack / 2, backgroundColor: v2Colors.bg },
  fill: {
    position: 'absolute',
    left: 0,
    height: v2Search.sliderTrack,
    borderRadius: v2Search.sliderTrack / 2,
    backgroundColor: v2Colors.dark,
  },
  knob: {
    position: 'absolute',
    left: 0,
    width: KNOB,
    height: KNOB,
    borderRadius: v2Radii.round,
    borderWidth: v2Search.sliderKnobBorder,
    borderColor: v2Colors.dark,
    backgroundColor: v2Colors.lime,
  },
});
