import { v2Colors, v2Radii, v2Sizes, type V2ColorToken } from '@moment/shared';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

export interface UnreadDotProps {
  /** Ring in the colour behind the dot, so it stands off an icon or photo. */
  ring?: V2ColorToken | null;
  style?: StyleProp<ViewStyle>;
}

/**
 * Orange dot for new chat messages (10pt, as on Home's chat button 1988:3871).
 * Figma's Bookings frames show no unread marker, so the v2 Bookings tab, booking
 * rows and Message use this one.
 */
export function UnreadDot({ ring = null, style }: UnreadDotProps) {
  return (
    <View
      accessible={false}
      style={[styles.dot, ring ? { borderWidth: v2Sizes.avatarBorder, borderColor: v2Colors[ring], width: D + B * 2, height: D + B * 2 } : null, style]}
    />
  );
}

const D = v2Sizes.unreadDot;
const B = v2Sizes.avatarBorder;

const styles = StyleSheet.create({
  dot: { width: D, height: D, borderRadius: v2Radii.round, backgroundColor: v2Colors.orange },
});
