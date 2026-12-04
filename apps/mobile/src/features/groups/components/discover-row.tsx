import { v2Colors, v2Groups, v2Opacity } from '@moment/shared';
import { Image } from 'expo-image';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { AvatarStack, Pill, V2Text } from '@/components/v2';
import { discoverLine } from '../labels';
import { parseFaces, type DiscoverGroup } from '../queries';
import { coverSource, toAvatar } from './people';

const G = v2Groups;

export interface DiscoverRowProps {
  group: DiscoverGroup;
  joining: boolean;
  onJoin: () => void;
  onPress: () => void;
}

/**
 * Discover row (1977:4443): 72pt photo, name, "1,240 members · weekend hikes",
 * faces with a "Verified only" or "Women only" pill, and the Join key.
 * Requested shows a grey key; members see "Open".
 */
export function DiscoverRow({ group: g, joining, onJoin, onPress }: DiscoverRowProps) {
  const cover = coverSource(g.cover_url);
  const people = parseFaces(g.faces).map(toAvatar);
  const member = g.my_status === 'active';
  const requested = g.my_status === 'requested';
  const label = member ? 'Open' : requested ? 'Requested' : 'Join';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[g.name, discoverLine(g), g.verified_only ? 'Verified only' : null, g.women_only ? 'Women only' : null].filter(Boolean).join(', ')}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.photo}>{cover ? <Image source={cover} style={styles.fill} contentFit="cover" transition={150} /> : null}</View>
      <View style={styles.text}>
        <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
          {g.name}
        </V2Text>
        <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
          {discoverLine(g)}
        </V2Text>
        <View style={styles.meta}>
          {people.length ? <AvatarStack people={people} max={3} size="xs" /> : null}
          {g.women_only ? <Pill label="Women only" variant="orangeSoft" /> : g.verified_only ? <Pill label="Verified only" variant="limeSoft" /> : null}
        </View>
      </View>
      <Pressable
        onPress={member ? onPress : onJoin}
        disabled={requested || joining}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${g.name}`}
        accessibilityState={{ disabled: requested || joining, busy: joining }}
        style={({ pressed }) => [styles.key, requested ? styles.keyRequested : styles.keyJoin, pressed && styles.pressed]}
      >
        {joining ? (
          <ActivityIndicator size="small" color={v2Colors.lime} />
        ) : (
          <V2Text variant="body12Bold" color={requested ? 'muted' : 'lime'}>
            {label}
          </V2Text>
        )}
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: G.discoverGap,
    padding: G.rowPadding,
    borderRadius: G.rowRadius,
    backgroundColor: v2Colors.card,
  },
  pressed: { opacity: v2Opacity.pressed },
  photo: { width: G.discoverPhoto, height: G.discoverPhoto, borderRadius: G.rowPhotoRadius, overflow: 'hidden', backgroundColor: v2Colors.bg },
  fill: { flex: 1 },
  text: { flex: 1, gap: G.rowLineGap },
  meta: { flexDirection: 'row', alignItems: 'center', gap: G.discoverMetaGap },
  key: { paddingHorizontal: G.joinX, paddingVertical: G.joinY, borderRadius: G.joinRadius },
  keyJoin: { backgroundColor: v2Colors.dark },
  keyRequested: { backgroundColor: v2Colors.bg },
});
