import { v2Colors, v2Radii, v2Search } from '@moment/shared';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Icon } from '../ui/icon';

export interface HeartCircleProps {
  saved: boolean;
  /** Circle size; defaults to the 36pt card heart. */
  size?: number;
  iconSize?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Save heart: the dark outline heart in a circle. White when not saved
 * (Results 2003:3075), lime when saved (Bucket List items 1999:3345).
 * Figma has no filled or coloured heart; saved is shown by the lime circle.
 * Wrap it in a Pressable for the tap.
 */
export function HeartCircle({ saved, size = v2Search.heart, iconSize = v2Search.heartIcon, style }: HeartCircleProps) {
  return (
    <View style={[styles.circle, { width: size, height: size, backgroundColor: saved ? v2Colors.lime : v2Colors.card }, style]}>
      <Icon name="v2-heart" size={iconSize} v2Color="dark" />
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { borderRadius: v2Radii.round, alignItems: 'center', justifyContent: 'center' },
});
