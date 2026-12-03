import type { BottomTabBarProps } from 'expo-router/tabs';
import { Tabs } from 'expo-router/tabs';
import { BottomBar, type BottomTab } from '@/components/v2';
import { PickReservationProvider } from '@/features/bookings/pick-reservation';
import { TabBarVisibilityProvider, useTabBarHidden } from '@/features/navigation/tab-bar-visibility';

/** Tab routes behind each v2 bottom bar tab. Menu shows the Profile screen until the v2 Menu (Phase 11). */
const ROUTE_OF: Record<BottomTab, string> = { home: 'home', bookings: 'bookings', groups: 'groups', menu: 'profile' };
const TAB_OF: Record<string, BottomTab> = { home: 'home', bookings: 'bookings', groups: 'groups', profile: 'menu' };

/** The v2 Nav/Bottom Bar (1954:2722) as the tab bar. Explore and its raised button are gone in v2. */
function V2TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const hidden = useTabBarHidden();
  if (hidden) return null;
  const current = state.routes[state.index];
  return (
    <BottomBar
      active={TAB_OF[current?.name ?? 'home'] ?? 'home'}
      onSelect={(tab) => {
        const route = state.routes.find((r) => r.name === ROUTE_OF[tab]);
        if (!route) return;
        const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
        if (route.key !== current?.key && !event.defaultPrevented) navigateToTab(route.key);
      }}
    />
  );
}

export default function TabsLayout() {
  return (
    <TabBarVisibilityProvider>
      <PickReservationProvider>
        <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <V2TabBar {...props} />}>
          <Tabs.Screen name="home" options={{ title: 'Home' }} />
          <Tabs.Screen name="bookings" options={{ title: 'Bookings' }} />
          <Tabs.Screen name="groups" options={{ title: 'Groups' }} />
          <Tabs.Screen name="profile" options={{ title: 'Menu' }} />
        </Tabs>
      </PickReservationProvider>
    </TabBarVisibilityProvider>
  );
}
