import { v2Colors, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import { useId, useState, type ComponentRef, type ReactNode, type Ref } from 'react';
import { Pressable, StyleSheet, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { Icon } from '../ui/icon';
import { V2Text, v2TextStyle } from './text';

const BORDER = v2Sizes.border;
const STRENGTH_SEGMENTS = 4;

export interface TextFieldProps extends Omit<TextInputProps, 'style' | 'placeholderTextColor'> {
  /** Bold 14 label above the field. */
  label?: string;
  /** Grey help text under the field. Hidden while an error shows. */
  helperText?: string;
  /** Orange message under the field; also turns the field orange. */
  error?: string | null;
  /**
   * Field fill: `bg` (grey, on white screens such as Login, default) or `card`
   * (white, on grey screens such as Create group 1976:4226).
   */
  fill?: 'bg' | 'card';
  /** Password field: hides the text and adds the eye button. */
  password?: boolean;
  /** Password strength meter under the field, 0 to 4 segments filled. */
  strength?: number;
  /** Content before the text (e.g. the "PK +92" chip in Login to book 2009:3958). */
  leading?: ReactNode;
  /** Content after the text (e.g. a calendar icon). Ignored for password fields. */
  trailing?: ReactNode;
  style?: StyleProp<ViewStyle>;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

/**
 * v2 text field (Login email 2008:3065, Finish signing up 2009:3227): 56 tall,
 * radius 16, 16pt padding, Medium 14 text with a muted placeholder. Focused:
 * 1.5pt dark border. Error (not drawn in Figma; uses the OTP error colours):
 * soft orange fill, orange border, orange message.
 */
export function TextField({
  ref,
  label,
  helperText,
  error,
  fill = 'bg',
  password = false,
  strength,
  leading,
  trailing,
  style,
  accessibilityLabel,
  onFocus,
  onBlur,
  ...rest
}: TextFieldProps) {
  const labelId = useId();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const message = error || helperText;

  return (
    <View style={style}>
      {label ? (
        <V2Text variant="body14Bold" color="dark" nativeID={labelId} style={styles.label}>
          {label}
        </V2Text>
      ) : null}
      <View style={[styles.field, { backgroundColor: v2Colors[fill] }, focused && styles.focused, Boolean(error) && styles.error]}>
        {leading}
        <TextInput
          ref={ref}
          {...rest}
          secureTextEntry={password && !revealed}
          autoCapitalize={password ? 'none' : rest.autoCapitalize}
          autoCorrect={password ? false : rest.autoCorrect}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={styles.input}
          placeholderTextColor={v2Colors.muted}
          selectionColor={v2Colors.dark}
          accessibilityLabel={accessibilityLabel ?? label}
          accessibilityLabelledBy={label ? labelId : undefined}
          accessibilityHint={error ?? undefined}
        />
        {password ? (
          <Pressable
            onPress={() => setRevealed((r) => !r)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
          >
            <Icon name={revealed ? 'eye-disable' : 'v2-eye'} size={v2Sizes.fieldIcon} v2Color="muted" />
          </Pressable>
        ) : (
          trailing
        )}
      </View>
      {strength !== undefined ? <StrengthMeter value={strength} /> : null}
      {message ? (
        <V2Text
          variant="body12Medium"
          color={error ? 'orangeText' : 'muted'}
          style={styles.message}
          accessibilityRole={error ? 'alert' : undefined}
          accessibilityLiveRegion={error ? 'polite' : undefined}
        >
          {message}
        </V2Text>
      ) : null}
    </View>
  );
}

/**
 * Password strength: 4 segments, 4 tall, radius 2, 6 apart (2009:3227). Figma
 * only draws the empty state; filled segments use `dark`.
 */
export function StrengthMeter({ value }: { value: number }) {
  const filled = Math.max(0, Math.min(STRENGTH_SEGMENTS, Math.round(value)));
  return (
    <View style={styles.strength} accessible accessibilityLabel={`Password strength ${filled} of ${STRENGTH_SEGMENTS}`}>
      {Array.from({ length: STRENGTH_SEGMENTS }, (_, i) => (
        <View
          key={i}
          style={[
            styles.segment,
            {
              backgroundColor: i < filled ? v2Colors.dark : v2Colors.mutedOnDark,
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: v2Space.fieldLabel },
  field: {
    height: v2Sizes.field,
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.fieldIconGap,
    // The border is always there (transparent) so focus does not shift the text.
    paddingHorizontal: v2Space.fieldX - BORDER,
    borderWidth: BORDER,
    borderColor: 'transparent',
    borderRadius: v2Radii.field,
  },
  focused: { borderColor: v2Colors.dark },
  error: {
    backgroundColor: v2Colors.orangeSoft,
    borderColor: v2Colors.errorBorder,
  },
  input: {
    ...v2TextStyle('body14Medium'),
    color: v2Colors.dark,
    flex: 1,
    height: v2Sizes.field - BORDER * 2,
    // TextInput adds its own line box; a fixed lineHeight shifts the text on iOS.
    lineHeight: undefined,
    paddingVertical: 0,
  },
  message: { marginTop: v2Space.fieldMessage },
  strength: {
    flexDirection: 'row',
    gap: v2Space.strengthGap,
    marginTop: v2Space.titleTop,
  },
  segment: {
    flex: 1,
    height: v2Sizes.strength,
    borderRadius: v2Sizes.strength / 2,
  },
});
