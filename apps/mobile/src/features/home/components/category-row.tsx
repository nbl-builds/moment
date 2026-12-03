import { v2Colors, v2Home, v2Opacity, v2Space } from '@moment/shared';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { V2Text } from '@/components/v2';
import { HOME_CATEGORIES, type HomeCategory } from '../categories';

/** Category row (1988:3882): 58pt white tiles (Trips lime), 26pt icons, SemiBold 12 labels. */
export function CategoryRow({ onPress }: { onPress: (category: HomeCategory) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row} accessibilityLabel="Categories">
      {HOME_CATEGORIES.map((c) => (
        <Pressable key={c.key} onPress={() => onPress(c)} accessibilityRole="button" accessibilityLabel={c.label} style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
          <View style={[styles.tile, c.highlight && styles.tileLime]}>
            <Icon name={c.icon} size={v2Home.categoryIcon} v2Color="dark" />
          </View>
          <V2Text variant="body12SemiBold" color="dark" align="center" numberOfLines={1}>
            {c.label}
          </V2Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: v2Home.categoryGap, paddingHorizontal: v2Space.screenX },
  item: { width: v2Home.categoryTile, alignItems: 'center', gap: v2Home.categoryGap },
  tile: {
    width: v2Home.categoryTile,
    height: v2Home.categoryTile,
    borderRadius: v2Home.categoryRadius,
    backgroundColor: v2Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileLime: { backgroundColor: v2Colors.lime },
  pressed: { opacity: v2Opacity.pressed },
});
