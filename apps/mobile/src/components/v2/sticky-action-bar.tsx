import { v2Colors, v2Radii, v2Sizes, v2Space, withAlpha } from '@moment/shared';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from './button';
import { V2Text } from './text';

export interface StickyActionBarProps {
  /** Small grey caption and bold value on the left ("Total" / "Rs 5,474"). */
  label?: string;
  value?: string;
  action: {
    label: string;
    onPress: () => void;
    loading?: boolean;
    disabled?: boolean;
  };
  /** Replaces the label and value with custom content. */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}

/**
 * v2 sticky action bar (Confirm booking "Pay bar" 1993:3699): a dark bar,
 * radius 20, 18 / 12 padding, with a small lime button, pinned 20pt from the
 * sides above the home indicator, with a 140pt fade from the page colour above it.
 * Place it as the last child of a screen (it positions itself absolutely).
 */
export function StickyActionBar({ label, value, action, children, style }: StickyActionBarProps) {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, v2Space.stack);

  return (
    <View style={[styles.wrap, style]} pointerEvents="box-none">
      <LinearGradient
        pointerEvents="none"
        colors={[withAlpha(v2Colors.bg, 0), v2Colors.bg, v2Colors.bg]}
        locations={[0, 0.4, 1]}
        style={[styles.fade, { height: v2Sizes.fade + bottom }]}
      />
      <View style={[styles.bar, { marginBottom: bottom }]}>
        <View style={styles.text}>
          {children ?? (
            <>
              {label ? (
                <V2Text variant="body12Medium" color="mutedOnDark">
                  {label}
                </V2Text>
              ) : null}
              {value ? (
                <V2Text variant="body16Bold" color="textOnDark" numberOfLines={1}>
                  {value}
                </V2Text>
              ) : null}
            </>
          )}
        </View>
        <Button label={action.label} onPress={action.onPress} loading={action.loading} disabled={action.disabled} variant="lime" size="small" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-end',
  },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.rowGap,
    marginHorizontal: v2Space.screenX,
    paddingHorizontal: v2Space.barX,
    paddingVertical: v2Space.barY,
    borderRadius: v2Radii.banner,
    backgroundColor: v2Colors.dark,
  },
  text: { flex: 1, gap: v2Space.lineGap },
});
