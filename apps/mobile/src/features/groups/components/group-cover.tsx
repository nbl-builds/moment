import { v2Colors, v2GroupInside, v2Opacity, v2Radii, v2Sizes, v2Space, withAlpha } from '@moment/shared';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AvatarStack, BackButton, Pill, V2Text } from '@/components/v2';
import { memberCount, typeLabel } from '../labels';
import type { GroupDetail, Person } from '../queries';
import { coverSource, toAvatar } from './people';

const S = v2GroupInside;
const SCRIM = S.coverScrim.alphas.map((a) => withAlpha(v2Colors.dark, a)) as [string, string, ...string[]];
const LOCATIONS = [...S.coverScrim.locations] as [number, number, ...number[]];

/**
 * Group cover (For you 1972:3873): photo with a dark scrim, back and "•••",
 * the type and privacy pills, the name, faces with "4 members" and a lime
 * "+ Invite" key. The grey sheet below overlaps it by 24.
 */
export function GroupCover({ group, people, onMore, onInvite }: { group: GroupDetail; people: Person[]; onMore: () => void; onInvite: () => void }) {
  const insets = useSafeAreaInsets();
  const cover = coverSource(group.cover_url);
  return (
    <View style={[styles.cover, { height: S.cover + insets.top }]}>
      {cover ? <Image source={cover} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
      <LinearGradient colors={SCRIM} locations={LOCATIONS} style={StyleSheet.absoluteFill} pointerEvents="none" />
      <View style={[styles.top, { top: insets.top + v2Space.headerTop }]}>
        <BackButton />
        <Pressable onPress={onMore} accessibilityRole="button" accessibilityLabel="Group options" style={({ pressed }) => [styles.more, pressed && styles.pressed]}>
          <V2Text variant="body14Bold" color="dark">
            •••
          </V2Text>
        </Pressable>
      </View>
      <View style={styles.text}>
        <View style={styles.pills}>
          <Pill label={typeLabel(group.type)} variant="lime" />
          <Pill label={group.visibility === 'private' ? 'Private' : 'Public'} variant="card" />
        </View>
        <V2Text variant="h2" color="textOnDark" numberOfLines={1} accessibilityRole="header">
          {group.name}
        </V2Text>
        <View style={styles.row}>
          <View style={styles.faces}>
            <AvatarStack people={people.map(toAvatar)} max={4} size="md" on="dark" />
            <V2Text variant="body12SemiBold" color="mutedOnDark">
              {memberCount(people.length)}
            </V2Text>
          </View>
          <Pressable onPress={onInvite} accessibilityRole="button" accessibilityLabel="Invite people" style={({ pressed }) => [styles.invite, pressed && styles.pressed]}>
            <V2Text variant="body14Bold" color="dark">
              + Invite
            </V2Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: { backgroundColor: v2Colors.darkRaised, overflow: 'hidden' },
  pressed: { opacity: v2Opacity.pressed },
  top: { position: 'absolute', left: v2Space.screenX, right: v2Space.screenX, flexDirection: 'row', justifyContent: 'space-between' },
  more: {
    width: v2Sizes.backButton,
    height: v2Sizes.backButton,
    borderRadius: v2Radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.card,
  },
  text: { position: 'absolute', left: v2Space.screenX, right: v2Space.screenX, bottom: S.sheetOverlap + S.coverToSheet, gap: S.coverGap },
  pills: { flexDirection: 'row', gap: S.coverPillGap },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  faces: { flexDirection: 'row', alignItems: 'center', gap: S.coverFacesGap },
  invite: { paddingHorizontal: S.keyX, paddingVertical: S.keyY, borderRadius: S.inviteRadius, backgroundColor: v2Colors.lime },
});
