import { v2Home, v2Space } from '@moment/shared';
import { Pressable, StyleSheet, View } from 'react-native';
import { V2Text } from '@/components/v2';

/** v2 Home section header (1988:3931): H4 title, muted Bold 14 "See all". */
export function SectionHeader({ title, onSeeAll }: { title: string; onSeeAll?: () => void }) {
  return (
    <View style={styles.row}>
      <V2Text variant="h4" color="dark" accessibilityRole="header" numberOfLines={1} style={styles.title}>
        {title}
      </V2Text>
      {onSeeAll ? (
        <Pressable onPress={onSeeAll} hitSlop={10} accessibilityRole="button" accessibilityLabel={`See all ${title}`}>
          <V2Text variant="body14Bold" color="muted">
            See all
          </V2Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: v2Home.headerToContent,
    paddingHorizontal: v2Space.screenX,
  },
  title: { flexShrink: 1 },
});
