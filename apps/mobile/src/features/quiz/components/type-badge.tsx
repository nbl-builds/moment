import { v2Colors, v2Quiz, v2Radii, type V2TextStyleToken } from '@moment/shared';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { V2Text } from '@/components/v2';

export interface TypeBadgeProps {
  initials: string;
  /** Outer size: 132 result, 72 stats, 64 intro, 48 option, 44 grid, 24 on a face. */
  size: number;
  /** lime: the 135deg lime ring (yours, picked); grey: the other types in the grid (1983:3685). */
  tone?: 'lime' | 'grey';
  style?: StyleProp<ViewStyle>;
}

/** Text inside the dark centre, by badge size (Figma: 32 / 16 / 12). */
function textVariant(size: number): V2TextStyleToken {
  if (size >= 100) return 'h1';
  if (size >= 60) return 'body16Bold';
  if (size >= 40) return 'body12Bold';
  return 'body10Bold';
}

/** Adventure type badge (Badge/WW 1981:3585): a ring with the type's initials on a dark centre. */
export function TypeBadge({ initials, size, tone = 'lime', style }: TypeBadgeProps) {
  const inner = size * v2Quiz.badgeInner;
  const ring = { width: size, height: size, borderRadius: v2Radii.round };
  const centre = (
    <View style={[styles.centre, { width: inner, height: inner }]}>
      <V2Text variant={textVariant(size)} color={tone === 'lime' ? 'lime' : 'textOnDark'} numberOfLines={1}>
        {initials}
      </V2Text>
    </View>
  );
  if (tone === 'grey') return <View style={[styles.ring, styles.grey, ring, style]}>{centre}</View>;
  return (
    <LinearGradient
      colors={v2Quiz.badgeGradient}
      locations={[0, v2Quiz.badgeGradientStop]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.ring, ring, style]}
    >
      {centre}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  ring: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  grey: { backgroundColor: v2Colors.mutedOnDark },
  centre: {
    borderRadius: v2Radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.dark,
  },
});
