import { v2Colors, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { V2Text } from './text';

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

export interface ProgressBarProps {
  /** 0 to 1. */
  value: number;
  /** light: grey track, dark fill (Plans 1973:4059). onDark: raised track, lime fill (Checklist 1974:4079). */
  tone?: 'light' | 'onDark';
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** v2 continuous progress bar: 8 tall, radius 4. */
export function ProgressBar({ value, tone = 'light', accessibilityLabel, style }: ProgressBarProps) {
  const v = clamp01(value);
  return (
    <View
      style={[
        styles.track,
        {
          backgroundColor: tone === 'light' ? v2Colors.mutedOnDark : v2Colors.darkRaised,
        },
        style,
      ]}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${v * 100}%`,
            backgroundColor: tone === 'light' ? v2Colors.dark : v2Colors.lime,
          },
        ]}
      />
    </View>
  );
}

export interface StepProgressProps {
  steps: number;
  /** Steps fully done (0 to steps). */
  done: number;
  /** Share of the next step already done (0 to 1), as on the quiz (1981:3641). */
  partial?: number;
  /** Caption under the bar: left Bold 12 dark, right Medium 12 muted (quiz). */
  captionLeft?: string;
  captionRight?: string;
  /** Finished steps: dark (Create group) or lime (quiz sections 1981:3704). The current step always fills dark. */
  doneTone?: 'dark' | 'lime';
  style?: StyleProp<ViewStyle>;
}

/** v2 stepped progress: segments 6 tall, radius 3, 6 apart (Create group 1976:4253, quiz 1981:3641). */
export function StepProgress({ steps, done, partial = 0, captionLeft, captionRight, doneTone = 'dark', style }: StepProgressProps) {
  return (
    <View style={style}>
      <View
        style={styles.steps}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={captionLeft}
        accessibilityValue={{ min: 0, max: steps, now: done }}
      >
        {Array.from({ length: steps }, (_, i) => {
          const fill = i < done ? 1 : i === done ? clamp01(partial) : 0;
          return (
            <View key={i} style={styles.step}>
              {fill > 0 ? (
                <View style={[styles.stepFill, i < done && doneTone === 'lime' && styles.stepDoneLime, { width: `${fill * 100}%` }]} />
              ) : null}
            </View>
          );
        })}
      </View>
      {captionLeft || captionRight ? (
        <View style={styles.caption}>
          <V2Text variant="body12Bold" color="dark">
            {captionLeft}
          </V2Text>
          <V2Text variant="body12Medium" color="muted">
            {captionRight}
          </V2Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: v2Sizes.progress,
    borderRadius: v2Radii.progress,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: v2Radii.progress },
  steps: { flexDirection: 'row', gap: v2Space.progressStepGap },
  step: {
    flex: 1,
    height: v2Sizes.progressStep,
    borderRadius: v2Radii.progressStep,
    backgroundColor: v2Colors.mutedOnDark,
    overflow: 'hidden',
  },
  stepFill: {
    height: '100%',
    borderRadius: v2Radii.progressStep,
    backgroundColor: v2Colors.dark,
  },
  stepDoneLime: { backgroundColor: v2Colors.lime },
  caption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: v2Space.progressCaption,
  },
});
