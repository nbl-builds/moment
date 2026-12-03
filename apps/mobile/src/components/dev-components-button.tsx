import { radii, spacing, v2Colors, v2FontFamilyByWeight, v2TextStyles } from '@moment/shared';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * TEMPORARY (mobile v2, Phase 1): a "Components" pill that opens the v2
 * components dev screen. Development bundles only (`__DEV__` is false in
 * release builds). Remove with app/dev/components.tsx.
 */
export function DevComponentsButton() {
  const insets = useSafeAreaInsets();
  if (!__DEV__) return null;
  const label = v2TextStyles.body12Bold;

  return (
    <Pressable
      onPress={() => router.push('/dev/components')}
      accessibilityRole="button"
      accessibilityLabel="Open v2 components dev screen"
      style={[styles.pill, { bottom: Math.max(insets.bottom - 32, spacing.xxs) }]}
    >
      <Text style={{ fontFamily: v2FontFamilyByWeight[label.fontWeight], fontSize: label.fontSize, color: v2Colors.dark }}>Components</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    position: 'absolute',
    right: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: v2Colors.lime,
    zIndex: 1000,
    elevation: 1000,
  },
});
