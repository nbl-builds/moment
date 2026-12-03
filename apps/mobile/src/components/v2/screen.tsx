import { v2Colors, v2Space } from '@moment/shared';
import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface ScreenProps {
  children: ReactNode;
  /** Scrolls its content (default). Pass false for screens that lay out their own lists. */
  scroll?: boolean;
  /** Extra space at the bottom, e.g. the height of a sticky action bar. */
  bottomInset?: number;
  /** Background: grey page (default) or white (onboarding, auth and success screens). */
  background?: 'bg' | 'card';
  contentStyle?: StyleProp<ViewStyle>;
}

/**
 * v2 page: grey background, safe areas, 20pt side margins. Content starts 8pt
 * below the status bar, where the back button sits (y 52 in Figma).
 */
export function Screen({ children, scroll = true, bottomInset = 0, background = 'bg', contentStyle }: ScreenProps) {
  const insets = useSafeAreaInsets();
  const padding: ViewStyle = {
    paddingTop: insets.top + v2Space.headerTop,
    paddingBottom: insets.bottom + v2Space.titleBottom + bottomInset,
    paddingHorizontal: v2Space.screenX,
  };
  const bg = { backgroundColor: v2Colors[background] };

  if (!scroll) return <View style={[styles.fill, bg, padding, contentStyle]}>{children}</View>;
  return (
    <ScrollView style={[styles.fill, bg]} contentContainerStyle={[padding, contentStyle]} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
});
