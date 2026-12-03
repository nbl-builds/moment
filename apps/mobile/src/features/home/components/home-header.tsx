import { v2Colors, v2Home, v2Opacity, v2Radii, v2Space } from '@moment/shared';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { V2Text } from '@/components/v2';

interface HomeHeaderProps {
  greeting: string;
  /** "Islamabad, Pakistan"; null shows "Pakistan". */
  place: string | null;
  hasUnread: boolean;
  onChat: () => void;
  onSaved: () => void;
  onSearch: () => void;
  onFilters: () => void;
}

/**
 * Home top (1988:3864): greeting and city, round chat (unread dot) and saved
 * buttons, then the search bar with its dark filter key.
 */
export function HomeHeader({ greeting, place, hasUnread, onChat, onSaved, onSearch, onFilters }: HomeHeaderProps) {
  return (
    <View style={styles.top}>
      <View style={styles.header}>
        <View style={styles.where}>
          <V2Text variant="body14Medium" color="muted" numberOfLines={1}>
            {greeting}
          </V2Text>
          <View style={styles.city}>
            <Icon name="v2-pin-outline" size={v2Home.pin} v2Color="dark" />
            <V2Text variant="body16Bold" color="dark" numberOfLines={1} style={styles.cityText}>
              {place ?? 'Pakistan'}
            </V2Text>
          </View>
        </View>
        <View style={styles.buttons}>
          <Pressable
            onPress={onChat}
            hitSlop={4}
            accessibilityRole="button"
            accessibilityLabel={hasUnread ? 'Messages, unread' : 'Messages'}
            style={({ pressed }) => [styles.round, pressed && styles.pressed]}
          >
            <Icon name="v2-chat-bubble" size={v2Home.headerIcon} v2Color="dark" />
            {hasUnread ? <View style={styles.dot} /> : null}
          </Pressable>
          <Pressable onPress={onSaved} hitSlop={4} accessibilityRole="button" accessibilityLabel="Saved" style={({ pressed }) => [styles.round, pressed && styles.pressed]}>
            <Icon name="v2-heart" size={v2Home.headerIcon} v2Color="dark" />
          </Pressable>
        </View>
      </View>

      <Pressable onPress={onSearch} accessibilityRole="search" accessibilityLabel="Search salons, tutors, trips" style={styles.search}>
        <Icon name="v2-search" size={v2Home.searchIcon} v2Color="muted" />
        <V2Text variant="body14Medium" color="muted" numberOfLines={1} style={styles.searchText}>
          Search salons, tutors, trips…
        </V2Text>
        <Pressable onPress={onFilters} hitSlop={4} accessibilityRole="button" accessibilityLabel="Filters" style={({ pressed }) => [styles.filter, pressed && styles.pressed]}>
          <Icon name="v2-filter" size={v2Home.filterIcon} v2Color="lime" />
        </Pressable>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: v2Space.screenX, gap: v2Home.topGap },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: v2Home.headerButtonGap },
  where: { flex: 1, gap: v2Space.lineGap },
  city: { flexDirection: 'row', alignItems: 'center', gap: v2Home.cityGap },
  cityText: { flexShrink: 1 },
  buttons: { flexDirection: 'row', gap: v2Home.headerButtonGap },
  round: {
    width: v2Home.headerButton,
    height: v2Home.headerButton,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: {
    position: 'absolute',
    top: v2Home.unreadDotInset,
    right: v2Home.unreadDotInset,
    width: v2Home.unreadDot,
    height: v2Home.unreadDot,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.orange,
  },
  search: {
    height: v2Home.searchHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.fieldIconGap,
    paddingLeft: v2Home.searchLeft,
    paddingRight: v2Home.searchRight,
    borderRadius: v2Radii.row,
    backgroundColor: v2Colors.card,
  },
  searchText: { flex: 1 },
  filter: {
    width: v2Home.filterKey,
    height: v2Home.filterKey,
    borderRadius: v2Radii.buttonSm,
    backgroundColor: v2Colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: v2Opacity.pressed },
});
