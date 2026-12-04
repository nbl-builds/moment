import { v2Colors, v2Space } from '@moment/shared';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/tabs';
import { Tabs } from 'expo-router/tabs';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Keyboard, Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, EmptyState, GroupBar, type GroupTab } from '@/components/v2';
import { useLoginSheetForGuests } from '@/features/auth/guest-gate';
import { useSession } from '@/features/auth/use-session';
import { useGroup, useMembership } from '@/features/groups/queries';
import { TabBarVisibilityProvider, useTabBarHidden } from '@/features/navigation/tab-bar-visibility';
import { usePlansLive } from '@/features/plans/queries';

/** Route behind each Nav/Group Bar tab (1958:3886). */
const ROUTE_OF: Record<GroupTab, string> = { forYou: 'index', suggestions: 'suggestions', plans: 'plans', chat: 'chat', members: 'members' };
const TAB_OF: Record<string, GroupTab> = { index: 'forYou', suggestions: 'suggestions', plans: 'plans', chat: 'chat', members: 'members', personality: 'forYou' };

/** True while the keyboard is up, so the chat composer sits right on it. */
function useKeyboardShown() {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setShown(true));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setShown(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return shown;
}

function GroupTabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const keyboard = useKeyboardShown();
  const hidden = useTabBarHidden();
  if (keyboard || hidden) return null;
  const current = state.routes[state.index];
  return (
    <GroupBar
      active={TAB_OF[current?.name ?? 'index'] ?? 'forYou'}
      onSelect={(tab) => {
        const route = state.routes.find((r) => r.name === ROUTE_OF[tab]);
        if (!route) return;
        const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
        if (route.key !== current?.key && !event.defaultPrevented) navigateToTab(route.key);
      }}
    />
  );
}

/**
 * Inside a group (Phase 8b): For you, Suggestions, Plans (8c, a stack), Chat and
 * Members under the dark Nav/Group Bar. Only active members get in; someone
 * still invited goes to their invite. Join requests stay a pushed screen.
 * The bar steps aside while a tab shows a sheet (useHideTabBarWhile).
 */
export default function GroupTabsLayout() {
  const insets = useSafeAreaInsets();
  useLoginSheetForGuests('join');
  const { id } = useLocalSearchParams<{ id: string }>();
  const session = useSession();
  const group = useGroup(id);
  const { mine, isMember } = useMembership(group.data);
  // Plans update live while you are anywhere in the group (Split payment and Create plan sit over these tabs).
  usePlansLive(isMember ? id : undefined);

  if (group.data && mine?.status === 'invited') {
    return <Redirect href={{ pathname: '/group/join/[token]', params: { token: group.data.invite_code } }} />;
  }
  if (!group.data || !isMember) {
    const failed = group.isError || (group.data && !isMember) || session === null;
    return (
      <View style={[styles.screen, { paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX }]}>
        <BackButton />
        <View style={styles.state}>
          {failed ? (
            <EmptyState
              title="Couldn’t open this group"
              body={
                group.isError
                  ? 'Check your connection and try again. It may also have been deleted.'
                  : 'It may have been deleted, or you’re not a member any more.'
              }
              action={
                group.isError
                  ? { label: 'Try again', onPress: () => void group.refetch() }
                  : { label: 'Go to Groups', onPress: () => router.replace('/groups') }
              }
            />
          ) : (
            <ActivityIndicator color={v2Colors.dark} />
          )}
        </View>
      </View>
    );
  }

  return (
    <TabBarVisibilityProvider>
      <Tabs screenOptions={{ headerShown: false, sceneStyle: styles.screen }} tabBar={(props) => <GroupTabBar {...props} />}>
        <Tabs.Screen name="index" options={{ title: 'For you' }} />
        <Tabs.Screen name="suggestions" options={{ title: 'Suggestions' }} />
        <Tabs.Screen name="plans" options={{ title: 'Plans' }} />
        <Tabs.Screen name="chat" options={{ title: 'Chat' }} />
        <Tabs.Screen name="members" options={{ title: 'Members' }} />
        {/* Group personality (1983:3881): opened from For you, not a tab of its own. */}
        <Tabs.Screen name="personality" options={{ title: 'Group personality', href: null }} />
      </Tabs>
    </TabBarVisibilityProvider>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  state: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
