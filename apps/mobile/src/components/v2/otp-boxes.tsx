import { OTP_LENGTH, v2Colors, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { V2Text } from './text';

const BORDER = v2Sizes.border;

export interface OtpBoxesProps {
  value: string;
  onChangeText: (code: string) => void;
  /** Error message: turns the cells orange and shows a banner under them (Code wrong 2008:3238). */
  error?: string | null;
  length?: number;
  autoFocus?: boolean;
  /** Called once all digits are entered. */
  onFilled?: (code: string) => void;
}

/**
 * v2 one-time code cells (Code 2008:3135 / 2008:3185 / 2008:3238): 64 tall,
 * radius 16, 10 apart, sharing the row width. Empty: grey. Active: 1.5pt dark
 * border. Filled: soft lime. Error: soft orange with an orange border.
 * One hidden TextInput keeps the number pad, paste and SMS autofill working.
 */
export function OtpBoxes({ value, onChangeText, error, length = OTP_LENGTH, autoFocus = true, onFilled }: OtpBoxesProps) {
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [focused, setFocused] = useState(false);

  const onChange = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, length);
    onChangeText(digits);
    if (digits.length === length && value.length !== length) onFilled?.(digits);
  };

  return (
    <View>
      <Pressable onPress={() => inputRef.current?.focus()} accessible={false} style={styles.row}>
        {Array.from({ length }, (_, i) => {
          const digit = value[i];
          const active = focused && !error && i === Math.min(value.length, length - 1) && value.length < length;
          return (
            <View key={i} accessible={false} style={[styles.cell, digit ? styles.filled : null, active && styles.active, error ? styles.error : null]}>
              {digit ? (
                <V2Text variant="h3" color="dark">
                  {digit}
                </V2Text>
              ) : null}
            </View>
          );
        })}
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoFocus={autoFocus}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="sms-otp"
          maxLength={length}
          caretHidden
          style={styles.hiddenInput}
          accessibilityLabel="Verification code"
          accessibilityHint={`Enter the ${length}-digit code`}
          accessibilityValue={{ text: value.split('').join(' ') }}
        />
      </Pressable>
      {error ? (
        <View style={styles.banner} accessibilityRole="alert" accessibilityLiveRegion="polite">
          <V2Text variant="body14Bold" color="orangeText">
            {error}
          </V2Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: v2Space.otpGap },
  cell: {
    flex: 1,
    height: v2Sizes.otpCell,
    borderRadius: v2Radii.field,
    borderWidth: BORDER,
    borderColor: 'transparent',
    backgroundColor: v2Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filled: { backgroundColor: v2Colors.limeSoft },
  active: { borderColor: v2Colors.dark },
  error: {
    backgroundColor: v2Colors.orangeSoft,
    borderColor: v2Colors.errorBorder,
  },
  banner: {
    marginTop: v2Space.otpBanner,
    backgroundColor: v2Colors.orangeSoft,
    borderRadius: v2Radii.errorBanner,
    paddingHorizontal: v2Space.errorBannerX,
    paddingVertical: v2Space.errorBannerY,
  },
  // Covers the cells so a tap anywhere focuses it; invisible but still accessible.
  hiddenInput: {
    ...StyleSheet.absoluteFill,
    color: 'transparent',
    opacity: 0.011,
  },
});
