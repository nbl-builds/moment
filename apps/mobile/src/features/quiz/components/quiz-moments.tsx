import { v2Colors, v2Quiz, v2Radii, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import { ScreenStatusBar } from '@/lib/status-bar';
import { useEffect } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated, { Easing, ReduceMotion, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, V2Text } from '@/components/v2';

const HALFWAY_RING = require('../../../../assets/v2/quiz/halfway-ring.svg');
const BUILDING_RING = require('../../../../assets/v2/quiz/building-ring.svg');

export interface QuizHalfwayProps {
  /** "You've finished Pace and Setting." */
  doneLabels: string[];
  minutesLeft: number;
  /** Sneak peek pills: "Thrill 74%". */
  peek: string[];
  onKeepGoing: () => void;
  onFinishLater: () => void;
}

/** Quiz: Halfway (1982:3556), after the second section. */
export function QuizHalfway({ doneLabels, minutesLeft, peek, onKeepGoing, onFinishLater }: QuizHalfwayProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.dark}>
      <ScreenStatusBar style="light" />
      <ScrollView contentContainerStyle={[styles.centre, { paddingTop: insets.top + v2Quiz.halfwayTop }]}>
        <View style={styles.ring} accessible accessibilityLabel="2 of 4 sections done">
          <Image source={HALFWAY_RING} style={StyleSheet.absoluteFill} contentFit="contain" />
          <View style={styles.ringText}>
            <V2Text variant="h1" color="textOnDark" align="center">
              2/4
            </V2Text>
            <V2Text variant="body12Medium" color="mutedOnDark" align="center">
              sections
            </V2Text>
          </View>
        </View>
        <V2Text variant="h1" color="textOnDark" align="center" accessibilityRole="header">
          Halfway there!
        </V2Text>
        <V2Text variant="body14Medium" color="mutedOnDark" align="center">
          {`You've finished ${doneLabels.join(' and ')}. Two short sections left, about ${minutesLeft} minutes.`}
        </V2Text>
        <View style={styles.hint}>
          <V2Text variant="body12Bold" color="mutedOnDark">
            A sneak peek
          </V2Text>
          <View style={styles.peek}>
            {peek.map((p) => (
              <View key={p} style={styles.peekPill}>
                <V2Text variant="body12Bold" color="dark">
                  {p}
                </V2Text>
              </View>
            ))}
          </View>
          <V2Text variant="body12Medium" color="mutedOnDark">
            Your full type appears at the end.
          </V2Text>
        </View>
      </ScrollView>
      <View style={[styles.buttons, { paddingBottom: insets.bottom + v2Space.titleBottom }]}>
        <Button label="Keep going" variant="lime" onPress={onKeepGoing} />
        <Button label="Finish later" variant="raised" size="compact" onPress={onFinishLater} />
      </View>
    </View>
  );
}

export interface QuizBuildingProps {
  /** Section names in order. */
  sections: string[];
  /** How many are ticked; the next one shows "Working…". */
  done: number;
  questionCount: number;
  /** Saving failed: message and Try again. */
  error?: string | null;
  onRetry?: () => void;
}

/** Quiz: Building your type (1982:3605), while the result is saved. The ring turns. */
export function QuizBuilding({ sections, done, questionCount, error, onRetry }: QuizBuildingProps) {
  const insets = useSafeAreaInsets();
  const turn = useSharedValue(0);
  useEffect(() => {
    turn.set(withRepeat(withTiming(1, { duration: 1400, easing: Easing.linear, reduceMotion: ReduceMotion.System }), -1, false));
  }, [turn]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get() * 360}deg` }] }));

  return (
    <View style={styles.dark}>
      <ScreenStatusBar style="light" />
      <ScrollView contentContainerStyle={[styles.centre, styles.buildingGap, { paddingTop: insets.top + v2Quiz.buildingTop }]}>
        <View style={styles.buildingRing}>
          <Animated.View style={[StyleSheet.absoluteFill, spin]}>
            <Image source={BUILDING_RING} style={StyleSheet.absoluteFill} contentFit="contain" />
          </Animated.View>
          <View style={styles.buildingCentre}>
            <V2Text variant="h1" color="lime">
              ?
            </V2Text>
          </View>
        </View>
        <V2Text variant="h2" color="textOnDark" align="center" accessibilityRole="header" accessibilityLiveRegion="polite">
          {error ? 'We couldn’t save your type' : 'Building your type…'}
        </V2Text>
        <V2Text variant="body14Medium" color="mutedOnDark" align="center">
          {error ?? `Matching your ${questionCount} answers across ${sections.length} spectrums.`}
        </V2Text>
        {error ? (
          <Button label="Try again" variant="lime" onPress={onRetry} />
        ) : (
          <View style={styles.steps}>
            {sections.map((label, i) => {
              const ticked = i < done;
              const working = i === done;
              return (
                <View key={label} style={styles.step} accessible accessibilityLabel={`${label}: ${ticked ? 'done' : working ? 'working' : 'waiting'}`}>
                  <View style={[styles.tick, !ticked && styles.tickOpen]}>
                    {ticked ? (
                      <V2Text variant="body12Bold" color="dark">
                        ✓
                      </V2Text>
                    ) : null}
                  </View>
                  <V2Text variant="body15Bold" color={working ? 'lime' : 'textOnDark'} style={styles.flex}>
                    {label}
                  </V2Text>
                  <V2Text variant="body12Medium" color="mutedOnDark">
                    {ticked ? 'Done' : working ? 'Working…' : ''}
                  </V2Text>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  dark: { flex: 1, backgroundColor: v2Colors.dark },
  centre: { alignItems: 'center', gap: v2Quiz.halfwayGap, paddingHorizontal: v2Space.screenX, paddingBottom: v2Space.screenBottom },
  buildingGap: { gap: v2Quiz.buildingGap },
  ring: { width: v2Quiz.halfwayRing, height: v2Quiz.halfwayRing },
  ringText: { position: 'absolute', top: v2Quiz.halfwayRingTextTop, left: 0, right: 0 },
  hint: {
    alignSelf: 'stretch',
    gap: v2Quiz.hintGap,
    padding: v2Quiz.hintPadding,
    borderRadius: v2Quiz.hintRadius,
    backgroundColor: v2Colors.darkRaised,
  },
  peek: { flexDirection: 'row', flexWrap: 'wrap', gap: v2Quiz.peekGap },
  peekPill: { paddingHorizontal: v2Quiz.pillX, paddingVertical: v2Quiz.pillY, borderRadius: v2Radii.pill, backgroundColor: v2Colors.lime },
  buttons: { gap: v2Quiz.buttonsGap, paddingHorizontal: v2Space.screenX },
  buildingRing: { width: v2Quiz.buildingRing, height: v2Quiz.buildingRing, alignItems: 'center', justifyContent: 'center' },
  buildingCentre: {
    width: v2Quiz.buildingCentre,
    height: v2Quiz.buildingCentre,
    borderRadius: v2Radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.darkRaised,
  },
  steps: {
    alignSelf: 'stretch',
    gap: v2Quiz.stepsGap,
    paddingHorizontal: v2Quiz.stepsX,
    paddingVertical: v2Quiz.stepsY,
    borderRadius: v2Quiz.hintRadius,
    backgroundColor: v2Colors.darkRaised,
  },
  step: { flexDirection: 'row', alignItems: 'center', gap: v2Quiz.stepGap },
  tick: {
    width: v2Quiz.stepTick,
    height: v2Quiz.stepTick,
    borderRadius: v2Radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.lime,
  },
  tickOpen: { backgroundColor: v2Colors.dark, borderWidth: v2Quiz.stepTickRing, borderColor: v2Colors.lime },
  flex: { flex: 1 },
});
