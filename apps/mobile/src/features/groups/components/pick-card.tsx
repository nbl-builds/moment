import { v2Colors, v2GroupInside, v2Opacity } from '@moment/shared';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Pill, V2Text } from '@/components/v2';
import type { ItemView } from '@/features/bucket-list/labels';

const S = v2GroupInside;

/**
 * "Picked for <group>" card (For you 1972:3873): 150pt photo with a lime
 * "✓ Fits 3 of 4" pill, title, provider line, price and a dark "Suggest" key.
 */
export function PickCard({
  item,
  fits,
  members,
  onSuggest,
  style,
}: {
  item: ItemView;
  fits: number;
  members: number;
  onSuggest: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const fitsLabel = `✓ Fits ${fits} of ${members}`;
  return (
    <Pressable
      onPress={item.open}
      accessibilityRole="button"
      accessibilityLabel={[item.title, item.subtitle, item.price, fits > 0 ? `fits ${fits} of ${members} members` : null].filter(Boolean).join(', ')}
      style={({ pressed }) => [styles.card, pressed && styles.pressed, style]}
    >
      <View style={styles.photo}>
        {item.image ? <Image source={item.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
        {fits > 0 ? <Pill label={fitsLabel} variant="lime" style={styles.pill} /> : null}
      </View>
      <View style={styles.body}>
        <V2Text variant="body16Bold" color="dark" numberOfLines={1}>
          {item.title}
        </V2Text>
        <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
          {item.subtitle}
        </V2Text>
        <View style={styles.priceRow}>
          <V2Text variant="body14Bold" color="dark" numberOfLines={1} style={styles.flex}>
            {item.price ?? ' '}
          </V2Text>
          <Pressable
            onPress={onSuggest}
            hitSlop={6}
            accessibilityRole="button"
            accessibilityLabel={`Suggest ${item.title} to the group`}
            style={({ pressed }) => [styles.suggest, pressed && styles.pressed]}
          >
            <V2Text variant="body12Bold" color="lime">
              Suggest
            </V2Text>
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: v2Opacity.pressed },
  card: { width: S.pickWidth, borderRadius: S.pickRadius, overflow: 'hidden', backgroundColor: v2Colors.card },
  photo: { height: S.pickPhoto, backgroundColor: v2Colors.bg },
  pill: { position: 'absolute', top: S.pickPillInset, left: S.pickPillInset },
  body: { padding: S.pickPadding, gap: S.pickLineGap },
  priceRow: { flexDirection: 'row', alignItems: 'center', paddingTop: S.pickPriceTop },
  suggest: { paddingHorizontal: S.suggestX, paddingVertical: S.suggestY, borderRadius: S.suggestRadius, backgroundColor: v2Colors.dark },
});
