import { v2BucketList, v2Colors, v2Opacity, v2Radii, v2Sizes } from '@moment/shared';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui';
import { V2Text } from '@/components/v2';
import { api } from '@/lib/api';

const B = v2BucketList;

export interface ListCardProps {
  name: string;
  /** "6 places · Shared". */
  meta: string;
  /** Up to three photos: the big one, then the two on the right. */
  photos: string[];
  onPress: () => void;
}

/**
 * List card (1999:3162): a 188pt collage (a big photo with the left corners
 * rounded and a 64pt column of two on the right), then the name and
 * "6 places · Shared". Missing photos show the grey page colour.
 */
export function BucketListCard({ name, meta, photos, onPress }: ListCardProps) {
  const [big, top, bottom] = photos.map((p) => api.media.url(p));
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${name}, ${meta}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.collage}>
        <Photo uri={big} style={styles.big} />
        <View style={styles.side}>
          <Photo uri={top} style={styles.sideTop} />
          <Photo uri={bottom} style={styles.sideBottom} />
        </View>
      </View>
      <View>
        <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
          {name}
        </V2Text>
        <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
          {meta}
        </V2Text>
      </View>
    </Pressable>
  );
}

function Photo({ uri, style }: { uri: string | null | undefined; style: object }) {
  return <View style={[styles.photo, style]}>{uri ? <Image source={uri} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}</View>;
}

/** New list tile (1999:3162): white, dashed 1.5pt border, a lime circle with a plus and "New list". */
export function NewListTile({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="New list"
      style={({ pressed }) => [styles.card, styles.newTile, pressed && styles.pressed]}
    >
      <View style={styles.plus}>
        <Icon name="v2-plus" size={B.plusIcon} v2Color="dark" />
      </View>
      <V2Text variant="body15Bold" color="dark">
        New list
      </V2Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, gap: B.cardGap },
  pressed: { opacity: v2Opacity.pressed },
  collage: { height: B.collageHeight, flexDirection: 'row', gap: B.collageGap },
  photo: { overflow: 'hidden', backgroundColor: v2Colors.card },
  big: { flex: 1, borderTopLeftRadius: v2Radii.card, borderBottomLeftRadius: v2Radii.card },
  side: { width: B.collageSide, gap: B.collageGap },
  sideTop: { flex: 1, borderTopRightRadius: v2Radii.card },
  sideBottom: { flex: 1, borderBottomRightRadius: v2Radii.card },
  newTile: {
    height: B.collageHeight,
    alignItems: 'center',
    justifyContent: 'center',
    gap: B.newTileGap,
    borderRadius: v2Radii.card,
    borderWidth: v2Sizes.border,
    borderStyle: 'dashed',
    borderColor: v2Colors.dashedBorder,
    backgroundColor: v2Colors.card,
  },
  plus: {
    width: B.newCircle,
    height: B.newCircle,
    borderRadius: v2Radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.lime,
  },
});
