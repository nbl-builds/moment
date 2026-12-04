import { v2Colors, v2GroupPlans, v2Opacity, v2Radii, v2Sizes, v2Space, withAlpha } from '@moment/shared';
import { Image, type ImageSource } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AvatarStack, BackButton, Pill, V2Text, type AvatarPerson } from '@/components/v2';

const P = v2GroupPlans;
const SCRIM = P.coverScrim.alphas.map((a) => withAlpha(v2Colors.dark, a)) as [string, string, ...string[]];
const LOCATIONS = [...P.coverScrim.locations] as [number, number, ...number[]];

/**
 * Plan detail cover (1973:4131): photo with a dark scrim, back and "•••", the
 * kind and group pills, the plan's name, and faces with "18 to 20 Jul · 4 going".
 * The grey sheet below overlaps it by 24.
 */
export function PlanCover({
  title,
  kind,
  groupName,
  photo,
  people,
  caption,
  onMore,
}: {
  title: string;
  kind: string;
  groupName: string;
  photo: ImageSource | null;
  people: AvatarPerson[];
  caption: string;
  onMore: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.cover, { height: P.cover + insets.top }]}>
      {photo ? <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
      <LinearGradient colors={SCRIM} locations={LOCATIONS} style={StyleSheet.absoluteFill} pointerEvents="none" />
      <View style={[styles.top, { top: insets.top + v2Space.headerTop }]}>
        <BackButton />
        <Pressable onPress={onMore} accessibilityRole="button" accessibilityLabel="Plan options" style={({ pressed }) => [styles.more, pressed && styles.pressed]}>
          <V2Text variant="body14Bold" color="dark">
            •••
          </V2Text>
        </Pressable>
      </View>
      <View style={styles.text}>
        <View style={styles.pills}>
          <Pill label={kind} variant="lime" />
          <Pill label={groupName} variant="card" />
        </View>
        <V2Text variant="h2" color="textOnDark" numberOfLines={1} accessibilityRole="header">
          {title}
        </V2Text>
        <View style={styles.faces}>
          <AvatarStack people={people} max={4} size="md" on="dark" />
          <V2Text variant="body12SemiBold" color="mutedOnDark" numberOfLines={1} style={styles.flex}>
            {caption}
          </V2Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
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
  text: { position: 'absolute', left: v2Space.screenX, right: v2Space.screenX, bottom: P.sheetOverlap + P.sheetY, gap: P.coverGap },
  pills: { flexDirection: 'row', gap: P.coverPillGap },
  faces: { flexDirection: 'row', alignItems: 'center', gap: P.coverFacesGap },
});
