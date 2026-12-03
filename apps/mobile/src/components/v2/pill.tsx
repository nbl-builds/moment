import { v2Colors, v2Radii, v2Space, type V2ColorToken } from '@moment/shared';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { V2Text } from './text';

/**
 * limeSoft: confirmed / added ("✓ Added" 1993:3655). orangeSoft: pending.
 * dark: checked in / official / small actions (lime label, "Add" 1993:3661).
 * lime: highlights such as ratings and "Default" (1993:3604, 2015:2575).
 * card: white, on photos ("Shop", "Company" 1988:3937). bg: grey, on white rows ("Shop" 1988:4050).
 */
export type PillVariant = 'limeSoft' | 'orangeSoft' | 'dark' | 'lime' | 'card' | 'bg';

export interface PillProps {
  label: string;
  variant?: PillVariant;
  style?: StyleProp<ViewStyle>;
}

const FILL: Record<PillVariant, V2ColorToken> = { limeSoft: 'limeSoft', orangeSoft: 'orangeSoft', dark: 'dark', lime: 'lime', card: 'card', bg: 'bg' };
const LABEL: Record<PillVariant, V2ColorToken> = { limeSoft: 'dark', orangeSoft: 'dark', dark: 'lime', lime: 'dark', card: 'dark', bg: 'dark' };

/** v2 status pill: Bold 12, 10 / 5 padding, radius 20. */
export function Pill({ label, variant = 'limeSoft', style }: PillProps) {
  return (
    <View style={[styles.pill, { backgroundColor: v2Colors[FILL[variant]] }, style]}>
      <V2Text variant="body12Bold" color={LABEL[variant]} numberOfLines={1}>
        {label}
      </V2Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignSelf: 'flex-start',
    paddingHorizontal: v2Space.pillX,
    paddingVertical: v2Space.pillY,
    borderRadius: v2Radii.pill,
  },
});
