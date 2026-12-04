import { v2Colors, v2Groups, v2Opacity, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { V2Text } from '@/components/v2';
import { memberCount } from '../labels';

/** Popular public groups tile (New user 1979:4316): 188 wide, 80pt photo, name and member count. */
export function PublicTile({ name, members, cover, onPress }: { name: string; members: number; cover: { uri: string } | null; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${memberCount(members)}`}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
    >
      <View style={styles.photo}>{cover ? <Image source={cover} style={styles.fill} contentFit="cover" transition={150} /> : null}</View>
      <View style={styles.text}>
        <V2Text variant="body14Bold" color="dark" numberOfLines={1}>
          {name}
        </V2Text>
        <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
          {memberCount(members)}
        </V2Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { width: v2Groups.tileWidth, borderRadius: v2Groups.tileRadius, overflow: 'hidden', backgroundColor: v2Colors.card },
  pressed: { opacity: v2Opacity.pressed },
  photo: { height: v2Groups.tilePhoto, backgroundColor: v2Colors.bg },
  fill: { flex: 1 },
  text: { paddingHorizontal: v2Groups.tileX, paddingVertical: v2Groups.tileY, gap: v2Space.lineGap },
});
