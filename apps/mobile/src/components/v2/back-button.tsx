import { v2Colors, v2Opacity, v2Radii, v2Sizes } from '@moment/shared';
import { router } from 'expo-router';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Icon } from '../ui/icon';

export interface BackButtonProps {
  /** Defaults to going back in the stack. */
  onPress?: () => void;
  /** card: white circle on grey screens (default); bg: grey circle on white screens (auth, 2008:3160). */
  fill?: 'card' | 'bg';
  style?: StyleProp<ViewStyle>;
}

/** v2 back button: 44pt white circle with a 24pt chevron (Figma "Button/back", e.g. 2015:2567). */
export function BackButton({ onPress, fill = 'card', style }: BackButtonProps) {
  return (
    <Pressable
      onPress={onPress ?? (() => router.back())}
      accessibilityRole="button"
      accessibilityLabel="Back"
      style={({ pressed }) => [styles.button, { backgroundColor: v2Colors[fill] }, pressed && styles.pressed, style]}
    >
      <Icon name="chevron-left" size={v2Sizes.icon} v2Color="dark" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: v2Sizes.backButton,
    height: v2Sizes.backButton,
    borderRadius: v2Radii.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: v2Opacity.pressed },
});
