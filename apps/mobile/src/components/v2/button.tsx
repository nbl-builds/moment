import { v2Colors, v2Opacity, v2Radii, v2Sizes, v2Space, type V2ColorToken, type V2TextStyleToken } from '@moment/shared';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { V2Text } from './text';

export type V2ButtonVariant = 'dark' | 'lime' | 'ghost' | 'white' | 'outline' | 'grey' | 'danger' | 'orange' | 'raised';
export type V2ButtonShape = 'rounded' | 'pill';
export type V2ButtonSize = 'large' | 'compact' | 'small';

export interface V2ButtonProps {
  label: string;
  onPress?: () => void;
  /**
   * dark (lime label, primary), lime, ghost (no fill), white, outline (white
   * with a light grey ring: "Continue with phone" 2008:3065), grey (sheet
   * secondary: "Not now" 2009:3722), danger (white with orange label), orange
   * (orange with a white label: "Delete list" 2000:4554), raised (dark grey
   * with a white label, on dark screens: "Finish later" 1982:3603).
   */
  variant?: V2ButtonVariant;
  /**
   * rounded: radius 16 (most screens, e.g. "Find something to book" 1995:3354).
   * pill: fully round (onboarding "Next" 2005:3080).
   */
  shape?: V2ButtonShape;
  /** large: 56 tall; compact: 52 tall (side by side); small: bar button (12 / 20 padding, radius 14). */
  size?: V2ButtonSize;
  /** Stretch to the parent's width (default for large and compact; small hugs its label). */
  fullWidth?: boolean;
  loading?: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

const FILL: Record<V2ButtonVariant, V2ColorToken | null> = { dark: 'dark', lime: 'lime', ghost: null, white: 'card', outline: 'card', grey: 'bg', danger: 'card', orange: 'orange', raised: 'darkRaised' };
const LABEL: Record<V2ButtonVariant, V2ColorToken> = {
  dark: 'lime',
  lime: 'dark',
  ghost: 'dark',
  white: 'dark',
  outline: 'dark',
  grey: 'dark',
  danger: 'orangeText',
  orange: 'textOnDark',
  raised: 'textOnDark',
};

/** v2 button. Labels are Manrope Bold 16 (14 for small). */
export function Button({
  label,
  onPress,
  variant = 'dark',
  shape = 'rounded',
  size = 'large',
  fullWidth,
  loading = false,
  disabled = false,
  accessibilityLabel,
  style,
}: V2ButtonProps) {
  const fill = FILL[variant];
  const labelColor = LABEL[variant];
  const small = size === 'small';
  const stretch = fullWidth ?? (!small && shape === 'rounded');
  const textVariant: V2TextStyleToken = small ? 'body14Bold' : 'body16Bold';
  const inactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        small ? styles.small : { height: size === 'compact' ? v2Sizes.buttonCompact : v2Sizes.button },
        {
          backgroundColor: fill ? v2Colors[fill] : 'transparent',
          borderRadius: shape === 'pill' ? v2Radii.round : small ? v2Radii.buttonSm : v2Radii.button,
          paddingHorizontal: small ? v2Space.buttonSmX : shape === 'pill' ? v2Space.buttonPillX : v2Space.buttonX,
        },
        variant === 'outline' && styles.outline,
        stretch && styles.fullWidth,
        pressed && !inactive && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      {/* Keep the label's width while loading so the button doesn't jump. */}
      <View style={loading && styles.hidden}>
        <V2Text variant={textVariant} color={labelColor} numberOfLines={1}>
          {label}
        </V2Text>
      </View>
      {loading ? <ActivityIndicator style={StyleSheet.absoluteFill} color={v2Colors[labelColor]} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center', flexDirection: 'row', alignSelf: 'flex-start' },
  small: { paddingVertical: v2Space.buttonSmY },
  fullWidth: { alignSelf: 'stretch' },
  outline: { borderWidth: v2Sizes.divider, borderColor: v2Colors.socialBorder },
  pressed: { opacity: v2Opacity.pressed },
  disabled: { opacity: v2Opacity.disabled },
  hidden: { opacity: 0 },
});
