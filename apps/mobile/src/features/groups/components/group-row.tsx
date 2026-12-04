import { v2Colors, v2Groups, v2Opacity } from '@moment/shared';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { AvatarStack, Pill, V2Text, type AvatarPerson, type PillVariant } from '@/components/v2';

const G = v2Groups;

export interface GroupRowProps {
  name: string;
  cover: { uri: string } | null;
  pill?: { label: string; variant: PillVariant } | null;
  line?: string | null;
  people: AvatarPerson[];
  /** "Trip crew · 4 members". */
  caption: string;
  onPress: () => void;
}

/**
 * Your groups row (1969:3912): white, radius 20, 64pt photo, name with a
 * status pill, one muted line, then faces and "Trip crew · 4 members".
 */
export function GroupRow({ name, cover, pill, line, people, caption, onPress }: GroupRowProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[name, pill?.label, line, caption].filter(Boolean).join(', ')}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.photo}>{cover ? <Image source={cover} style={styles.fill} contentFit="cover" transition={150} /> : null}</View>
      <View style={styles.text}>
        <View style={styles.nameRow}>
          <V2Text variant="body16Bold" color="dark" numberOfLines={1} style={styles.name}>
            {name}
          </V2Text>
          {pill ? <Pill label={pill.label} variant={pill.variant} /> : null}
        </View>
        {line ? (
          <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
            {line}
          </V2Text>
        ) : null}
        <AvatarStack people={people} max={3} size="sm" caption={caption} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: G.rowGap,
    padding: G.rowPadding,
    borderRadius: G.rowRadius,
    backgroundColor: v2Colors.card,
  },
  pressed: { opacity: v2Opacity.pressed },
  photo: { width: G.rowPhoto, height: G.rowPhoto, borderRadius: G.rowPhotoRadius, overflow: 'hidden', backgroundColor: v2Colors.bg },
  fill: { flex: 1 },
  text: { flex: 1, gap: G.rowLineGap },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: G.rowNameGap },
  name: { flexShrink: 1 },
});
