import { v2Colors, v2Groups, v2Opacity, v2Radii, withAlpha } from '@moment/shared';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';
import { AvatarStack, Pill, V2Text, type AvatarPerson } from '@/components/v2';

const G = v2Groups;
const SCRIM_COLORS = G.heroScrim.alphas.map((a) => withAlpha(v2Colors.dark, a)) as [string, string, ...string[]];
const SCRIM_LOCATIONS = [...G.heroScrim.locations] as [number, number, ...number[]];

export interface ComingUpCardProps {
  /** Plan or trip title ("Hunza trip"). */
  title: string;
  cover: { uri: string } | null;
  /** "In 3 days". */
  when: string;
  /** White pill ("Group trip"). */
  kind: string;
  people: AvatarPerson[];
  /** "Uni Friends · 4 going". */
  caption: string;
  /** "3 of 4 paid" (from payments; hidden until 8b). */
  chip?: string | null;
  onPress: () => void;
}

/** Coming up (1969:3878): 196pt photo card with a lime "In 3 days" pill, the title, faces and who's going. */
export function ComingUpCard({ title, cover, when, kind, people, caption, chip, onPress }: ComingUpCardProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Coming up: ${title}, ${when}, ${caption}${chip ? `, ${chip}` : ''}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {cover ? <Image source={cover} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
      <LinearGradient colors={SCRIM_COLORS} locations={SCRIM_LOCATIONS} style={StyleSheet.absoluteFill} pointerEvents="none" />
      <View style={styles.pills}>
        <Pill label={when} variant="lime" />
        <Pill label={kind} variant="card" />
      </View>
      <View style={styles.bottom}>
        <V2Text variant="h3" color="textOnDark" numberOfLines={1}>
          {title}
        </V2Text>
        <View style={styles.row}>
          <AvatarStack people={people} max={3} size="md" on="dark" caption={caption} style={styles.flex} />
          {chip ? (
            <View style={styles.chip}>
              <V2Text variant="body12Bold" color="textOnDark">
                {chip}
              </V2Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { height: G.heroHeight, borderRadius: v2Radii.photo, overflow: 'hidden', backgroundColor: v2Colors.darkRaised },
  pressed: { opacity: v2Opacity.pressed },
  flex: { flex: 1 },
  pills: { position: 'absolute', top: G.heroInset, left: G.heroInset, flexDirection: 'row', gap: G.heroPillGap },
  bottom: { position: 'absolute', left: G.heroInset, right: G.heroInset, bottom: G.heroInset, gap: G.heroTextGap },
  row: { flexDirection: 'row', alignItems: 'center', gap: G.heroPillGap },
  chip: {
    paddingHorizontal: G.heroChipX,
    paddingVertical: G.heroChipY,
    borderRadius: G.heroChipRadius,
    backgroundColor: withAlpha(v2Colors.textOnDark, G.heroChipAlpha),
  },
});
