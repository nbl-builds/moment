import { v2Colors, v2Home, v2Opacity, v2Radii } from '@moment/shared';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { V2Text } from '@/components/v2';

export interface ProTileProps {
  avatar: string | null;
  /** "Usman T.". */
  name: string;
  role: string | null;
  rating: string | null;
  onPress: () => void;
}

/** Top pros tile (1988:3974): 112 wide, 64pt round photo, name, role and a soft lime rating chip. */
export function ProTile({ avatar, name, role, rating, onPress }: ProTileProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[name, role, rating ? `rated ${rating}` : null].filter(Boolean).join(', ')}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
    >
      <View style={styles.avatar}>{avatar ? <Image source={avatar} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}</View>
      <V2Text variant="body14Bold" color="dark" align="center" numberOfLines={1} style={styles.line}>
        {name}
      </V2Text>
      {role ? (
        <V2Text variant="body12Medium" color="muted" align="center" numberOfLines={1} style={styles.line}>
          {role}
        </V2Text>
      ) : null}
      {rating ? (
        <View style={styles.rating}>
          <Icon name="v2-star-solid" size={v2Home.starSm} v2Color="dark" />
          <V2Text variant="body12Bold" color="dark">
            {rating}
          </V2Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    width: v2Home.proWidth,
    alignItems: 'center',
    gap: v2Home.proGap,
    paddingHorizontal: v2Home.proX,
    paddingVertical: v2Home.proY,
    borderRadius: v2Home.rowRadius,
    backgroundColor: v2Colors.card,
  },
  pressed: { opacity: v2Opacity.pressed },
  avatar: { width: v2Home.avatar, height: v2Home.avatar, borderRadius: v2Radii.round, overflow: 'hidden', backgroundColor: v2Colors.bg },
  line: { alignSelf: 'stretch' },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Home.proRatingGap,
    paddingHorizontal: v2Home.proRatingX,
    paddingVertical: v2Home.proRatingY,
    borderRadius: v2Radii.chip,
    backgroundColor: v2Colors.limeSoft,
  },
});
