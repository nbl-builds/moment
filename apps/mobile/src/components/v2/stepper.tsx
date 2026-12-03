import { v2Colors, v2Opacity, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { V2Text } from './text';

export interface StepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** What is being counted, for screen readers ("Adults" → "Fewer Adults" / "More Adults"). */
  accessibilityLabel: string;
  style?: StyleProp<ViewStyle>;
}

/** 40pt dark circle with a lime glyph; disabled is white with a grey ring (Guests sheet 1994:3987). */
function StepperButton({
  glyph,
  onPress,
  disabled,
  accessibilityLabel,
}: {
  glyph: string;
  onPress: () => void;
  disabled: boolean;
  accessibilityLabel: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.button, disabled && styles.buttonOff, pressed && !disabled && styles.pressed]}
    >
      <V2Text variant="body16Bold" color={disabled ? 'mutedOnDark' : 'lime'}>
        {glyph}
      </V2Text>
    </Pressable>
  );
}

/** v2 stepper: – value +, 14pt apart, Bold 16 value (Guests sheet 1994:3987). */
export function Stepper({ value, onChange, min = 0, max = Number.POSITIVE_INFINITY, accessibilityLabel, style }: StepperProps) {
  return (
    <View style={[styles.stepper, style]} accessible={false} accessibilityValue={{ min, max: Number.isFinite(max) ? max : undefined, now: value }}>
      <StepperButton glyph="–" disabled={value <= min} onPress={() => onChange(value - 1)} accessibilityLabel={`Fewer ${accessibilityLabel}`} />
      <V2Text variant="body16Bold" color="dark" accessibilityLabel={`${value} ${accessibilityLabel}`}>
        {value}
      </V2Text>
      <StepperButton glyph="+" disabled={value >= max} onPress={() => onChange(value + 1)} accessibilityLabel={`More ${accessibilityLabel}`} />
    </View>
  );
}

export interface StepperRowProps extends Omit<StepperProps, 'accessibilityLabel'> {
  /** Bold 15 label ("Adults"). */
  label: string;
  /** Medium 12 muted note ("Ages 13 or above"). */
  note?: string;
}

/** v2 stepper row: grey, radius 18, 16 / 14 padding, label and note on the left, stepper on the right. */
export function StepperRow({ label, note, style, ...stepper }: StepperRowProps) {
  return (
    <View style={[styles.row, style]}>
      <View style={styles.text}>
        <V2Text variant="body15Bold" color="dark">
          {label}
        </V2Text>
        {note ? (
          <V2Text variant="body12Medium" color="muted">
            {note}
          </V2Text>
        ) : null}
      </View>
      <Stepper {...stepper} accessibilityLabel={label} />
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', gap: v2Space.stepperGap },
  button: {
    width: v2Sizes.stepperButton,
    height: v2Sizes.stepperButton,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonOff: { backgroundColor: v2Colors.card, borderWidth: v2Sizes.divider, borderColor: v2Colors.disabledBorder },
  pressed: { opacity: v2Opacity.pressed },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.rowGap,
    paddingHorizontal: v2Space.bannerX,
    paddingVertical: v2Space.bannerY,
    borderRadius: v2Radii.row,
    backgroundColor: v2Colors.bg,
  },
  text: { flex: 1, gap: v2Space.lineGap },
});
