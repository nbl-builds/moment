import { clampScore, leaning, spectrumOf, v2Colors, v2Quiz, v2Radii, type SpectrumKey } from '@moment/shared';
import { useEffect, useRef } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, useCompetingGestures, usePanGesture, useTapGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { V2Text } from '@/components/v2';

export interface SpectrumBarProps {
  spectrum: SpectrumKey;
  /** 0 to 100 towards the left side. */
  score: number;
  /** light: white cards (Result 1982:3703); dark: Adventure stats (1983:3803). */
  tone?: 'light' | 'dark';
  /** Makes the bar draggable (Does this feel like you 1983:3601). */
  onChange?: (score: number) => void;
}

const KNOB = v2Quiz.knob;

/**
 * One spectrum: "78% Thrill" over "Chill", a 10pt track filled from the side
 * you lean to, and an 18pt knob at the score. Drag or tap it when `onChange`
 * is set; VoiceOver and TalkBack adjust it in steps of 5.
 */
export function SpectrumBar({ spectrum, score, tone = 'light', onChange }: SpectrumBarProps) {
  const s = spectrumOf(spectrum);
  const lean = leaning(spectrum, score);
  const strong = tone === 'light' ? 'dark' : 'lime';
  const weak = tone === 'light' ? 'muted' : 'mutedOnDark';

  const width = useSharedValue(0);
  const position = useSharedValue(score / 100);
  const last = useRef(score);
  useEffect(() => {
    last.current = score;
    position.set(score / 100);
  }, [score, position]);

  const emit = (p: number) => {
    const next = clampScore(p * 100);
    if (next !== last.current) {
      last.current = next;
      onChange?.(next);
    }
  };
  const moveTo = (x: number) => {
    'worklet';
    const w = width.get();
    if (w <= 0) return;
    const p = Math.min(1, Math.max(0, x / w));
    position.set(p);
    scheduleOnRN(emit, p);
  };
  const pan = usePanGesture({
    enabled: Boolean(onChange),
    activeOffsetX: [-4, 4],
    failOffsetY: [-10, 10],
    onUpdate: (e) => {
      'worklet';
      moveTo(e.x);
    },
  });
  const tap = useTapGesture({
    enabled: Boolean(onChange),
    onActivate: (e) => {
      'worklet';
      moveTo(e.x);
    },
  });
  const gesture = useCompetingGestures(pan, tap);

  const fillStyle = useAnimatedStyle(() => {
    const x = position.get() * width.get();
    return position.get() >= 0.5 ? { left: 0, width: x } : { left: x, width: width.get() - x };
  });
  const knobStyle = useAnimatedStyle(() => ({ transform: [{ translateX: position.get() * width.get() - KNOB / 2 }] }));

  const nudge = (by: number) => onChange?.(clampScore(score + by));

  return (
    <View style={styles.block}>
      <View style={styles.labels}>
        <V2Text variant="body14Bold" color={lean.side === 'left' ? strong : weak}>
          {lean.side === 'left' ? `${lean.percent}% ${s.left}` : s.left}
        </V2Text>
        <V2Text variant="body14Bold" color={lean.side === 'right' ? strong : weak}>
          {lean.side === 'right' ? `${s.right} ${lean.percent}%` : s.right}
        </V2Text>
      </View>
      <GestureDetector gesture={gesture}>
        <View
          style={styles.hit}
          onLayout={(e: LayoutChangeEvent) => width.set(e.nativeEvent.layout.width)}
          accessible
          accessibilityRole={onChange ? 'adjustable' : 'progressbar'}
          accessibilityLabel={`${s.label}: ${s.left} or ${s.right}`}
          accessibilityValue={{ text: `${lean.percent}% ${lean.label}` }}
          accessibilityActions={onChange ? [{ name: 'increment' }, { name: 'decrement' }] : undefined}
          // Increment moves towards the right side, like dragging right.
          onAccessibilityAction={(e) => nudge(e.nativeEvent.actionName === 'increment' ? 5 : -5)}
        >
          <View style={[styles.track, { backgroundColor: tone === 'light' ? v2Colors.mutedOnDark : v2Colors.darkRaised }]}>
            <Animated.View style={[styles.fill, { backgroundColor: tone === 'light' ? v2Colors.dark : v2Colors.lime }, fillStyle]} />
          </View>
          <Animated.View style={[styles.knob, { borderColor: tone === 'light' ? v2Colors.dark : v2Colors.lime }, knobStyle]} />
        </View>
      </GestureDetector>
    </View>
  );
}

/** Hit area around the 10pt track so the knob is easy to grab. */
const HIT = 28;

const styles = StyleSheet.create({
  block: { gap: v2Quiz.barGap },
  labels: { flexDirection: 'row', justifyContent: 'space-between' },
  hit: { height: HIT, justifyContent: 'center', marginVertical: -(HIT - v2Quiz.bar) / 2 },
  track: { height: v2Quiz.bar, borderRadius: v2Quiz.barRadius, overflow: 'hidden' },
  fill: { position: 'absolute', top: 0, bottom: 0, borderRadius: v2Quiz.barRadius },
  knob: {
    position: 'absolute',
    left: 0,
    top: (HIT - KNOB) / 2,
    width: KNOB,
    height: KNOB,
    borderRadius: v2Radii.round,
    borderWidth: v2Quiz.knobRing,
    backgroundColor: v2Colors.card,
  },
});
