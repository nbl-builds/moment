import { v2Space } from '@moment/shared';
import { FlatList, StyleSheet, type ListRenderItem } from 'react-native';

interface RailProps<T> {
  data: readonly T[];
  keyOf: (item: T) => string;
  renderItem: ListRenderItem<T>;
  /** Item width + gap: the list snaps one item at a time. */
  itemWidth: number;
  gap: number;
  accessibilityLabel: string;
}

/** Horizontal v2 rail that snaps card by card, starting at the 20pt page margin. */
export function Rail<T>({ data, keyOf, renderItem, itemWidth, gap, accessibilityLabel }: RailProps<T>) {
  return (
    <FlatList
      horizontal
      data={data}
      keyExtractor={keyOf}
      renderItem={renderItem}
      showsHorizontalScrollIndicator={false}
      snapToInterval={itemWidth + gap}
      snapToAlignment="start"
      decelerationRate="fast"
      disableIntervalMomentum
      contentContainerStyle={[styles.content, { gap }]}
      accessibilityLabel={accessibilityLabel}
    />
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: v2Space.screenX },
});
