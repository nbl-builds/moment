import { v2Colors, v2Opacity, v2Radii, v2Space } from '@moment/shared';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

export interface CardProps {
  children: ReactNode;
  /** Large cards (empty state, payment card visual) use radius 24; others 22. */
  size?: 'default' | 'large';
  /** Inner padding. Defaults to 16 (Figma "Card/…"); pass 0 for lists that pad their own rows. */
  padding?: number;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

function CardBase({ tone, children, size = 'default', padding = v2Space.card, onPress, accessibilityLabel, style }: CardProps & { tone: 'card' | 'dark' }) {
  const base: StyleProp<ViewStyle> = [
    styles.base,
    { backgroundColor: v2Colors[tone], borderRadius: size === 'large' ? v2Radii.cardLg : v2Radii.card, padding },
    style,
  ];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={accessibilityLabel} style={({ pressed }) => [base, pressed && styles.pressed]}>
      {children}
    </Pressable>
  );
}

/** v2 white card on the grey page: radius 22, no border, 16pt padding, 10pt gap (Figma 1993:3606). */
export function Card(props: CardProps) {
  return <CardBase tone="card" {...props} />;
}

/** v2 dark hero card for the main thing on a screen (Figma "Business" 1993:3599, "Ticket" 1996:3436). */
export function DarkCard(props: CardProps) {
  return <CardBase tone="dark" {...props} />;
}

const styles = StyleSheet.create({
  base: { gap: v2Space.cardGap, width: '100%' },
  pressed: { opacity: v2Opacity.pressed },
});
