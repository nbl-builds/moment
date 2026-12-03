import { v2Colors, v2Radii, v2Sizes, v2Space, type V2ColorToken } from '@moment/shared';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '../ui/icon';
import type { IconName } from '../ui/icons';
import { V2Text } from './text';
import { UnreadDot } from './unread-dot';

interface TabDef<T extends string> {
  key: T;
  label: string;
  icon: IconName;
  activeIcon: IconName;
  /** Icon box size (Menu draws at 28). */
  iconSize?: number;
}

interface Palette {
  bar: V2ColorToken;
  pillWidth: number;
  icon: V2ColorToken;
  label: V2ColorToken;
  activeLabel: V2ColorToken;
  divider: boolean;
}

interface NavBarBaseProps<T extends string> {
  tabs: readonly TabDef<T>[];
  palette: Palette;
  active: T;
  onSelect: (tab: T) => void;
  /** Tabs with something new (orange dot at the icon's top right; Bookings: unread messages). */
  dots?: Partial<Record<T, boolean>>;
  style?: StyleProp<ViewStyle>;
}

/**
 * Shared layout of both v2 nav bars: tabs 64 tall starting 8pt from the top,
 * a 32-tall lime pill (radius 16) behind the active icon, 24pt icons at the
 * top of the tab and 12pt labels 42pt down. The bottom safe area pads the bar.
 */
function NavBarBase<T extends string>({ tabs, palette, active, onSelect, dots, style }: NavBarBaseProps<T>) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: v2Colors[palette.bar],
          paddingBottom: Math.max(insets.bottom, v2Space.navTop),
        },
        palette.divider && styles.divider,
        style,
      ]}
      accessibilityRole="tabbar"
    >
      {tabs.map((tab) => {
        const on = tab.key === active;
        const size = tab.iconSize ?? v2Sizes.icon;
        return (
          <Pressable
            key={tab.key}
            onPress={() => onSelect(tab.key)}
            accessibilityRole="tab"
            accessibilityLabel={dots?.[tab.key] ? `${tab.label}, new messages` : tab.label}
            accessibilityState={{ selected: on }}
            style={styles.tab}
          >
            {on ? <View style={[styles.pill, { width: palette.pillWidth }]} /> : null}
            <View style={[styles.icon, { top: v2Space.navIconTop - (size - v2Sizes.icon) / 2 }]}>
              <Icon name={on ? tab.activeIcon : tab.icon} size={size} v2Color={on ? 'dark' : palette.icon} />
              {dots?.[tab.key] ? <UnreadDot ring={on ? null : palette.bar} style={styles.dot} /> : null}
            </View>
            <V2Text
              variant={on ? 'body12Bold' : 'body12Medium'}
              color={on ? palette.activeLabel : palette.label}
              align="center"
              numberOfLines={1}
              style={styles.label}
            >
              {tab.label}
            </V2Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export type BottomTab = 'home' | 'bookings' | 'groups' | 'menu';

const BOTTOM_TABS: readonly TabDef<BottomTab>[] = [
  { key: 'home', label: 'Home', icon: 'v2-home', activeIcon: 'v2-home-solid' },
  {
    key: 'bookings',
    label: 'Bookings',
    icon: 'calendar',
    activeIcon: 'v2-calendar-solid',
  },
  {
    key: 'groups',
    label: 'Groups',
    icon: 'v2-users',
    activeIcon: 'v2-users-solid',
  },
  {
    key: 'menu',
    label: 'Menu',
    icon: 'v2-menu',
    activeIcon: 'v2-menu',
    iconSize: v2Sizes.navMenuIcon,
  },
];

const BOTTOM_PALETTE: Palette = {
  bar: 'card',
  pillWidth: v2Sizes.navPillWidth,
  icon: 'subtle',
  label: 'muted',
  activeLabel: 'dark',
  divider: true,
};

export interface BottomBarProps {
  active: BottomTab;
  onSelect: (tab: BottomTab) => void;
  dots?: Partial<Record<BottomTab, boolean>>;
  style?: StyleProp<ViewStyle>;
}

/** v2 app bottom bar (Nav/Bottom Bar 1954:2722): white with a top divider; Home, Bookings, Groups, Menu. */
export function BottomBar(props: BottomBarProps) {
  return <NavBarBase tabs={BOTTOM_TABS} palette={BOTTOM_PALETTE} {...props} />;
}

export type GroupTab = 'forYou' | 'suggestions' | 'plans' | 'chat' | 'members';

const GROUP_TABS: readonly TabDef<GroupTab>[] = [
  {
    key: 'forYou',
    label: 'For you',
    icon: 'v2-star',
    activeIcon: 'v2-star-solid',
  },
  {
    key: 'suggestions',
    label: 'Suggestions',
    icon: 'v2-idea',
    activeIcon: 'v2-idea-solid',
  },
  {
    key: 'plans',
    label: 'Plans',
    icon: 'calendar',
    activeIcon: 'v2-calendar-solid',
  },
  { key: 'chat', label: 'Chat', icon: 'v2-chat', activeIcon: 'v2-chat-solid' },
  {
    key: 'members',
    label: 'Members',
    icon: 'v2-users',
    activeIcon: 'v2-users-solid',
  },
];

const GROUP_PALETTE: Palette = {
  bar: 'dark',
  pillWidth: v2Sizes.groupNavPillWidth,
  icon: 'subtleOnDark',
  label: 'subtleOnDark',
  activeLabel: 'lime',
  divider: false,
};

export interface GroupBarProps {
  active: GroupTab;
  onSelect: (tab: GroupTab) => void;
  style?: StyleProp<ViewStyle>;
}

/** v2 bar inside a group (Nav/Group Bar 1958:3886): dark, no divider; For you, Suggestions, Plans, Chat, Members. */
export function GroupBar(props: GroupBarProps) {
  return <NavBarBase tabs={GROUP_TABS} palette={GROUP_PALETTE} {...props} />;
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', paddingTop: v2Space.navTop },
  divider: {
    borderTopWidth: v2Sizes.divider,
    borderTopColor: v2Colors.mutedOnDark,
  },
  tab: { flex: 1, height: v2Sizes.navTab, alignItems: 'center' },
  pill: {
    position: 'absolute',
    top: v2Space.navPillTop,
    height: v2Sizes.navPillHeight,
    borderRadius: v2Radii.navPill,
    backgroundColor: v2Colors.lime,
  },
  icon: { position: 'absolute' },
  dot: { position: 'absolute', top: -v2Sizes.avatarBorder, right: -v2Sizes.avatarBorder },
  label: { position: 'absolute', top: v2Space.navLabelTop, left: 0, right: 0 },
});
