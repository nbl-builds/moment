import { v2Colors, v2Groups, v2Opacity, v2Space } from '@moment/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useDeferredValue, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { Icon } from '@/components/ui';
import { BackButton, EmptyState, PageTitle, V2Text, v2TextStyle } from '@/components/v2';
import { useGuestGate } from '@/features/auth/guest-gate';
import { DiscoverRow } from '@/features/groups/components/discover-row';
import { toastJoinError } from '@/features/groups/errors';
import { useDiscoverGroups, useJoinPublicGroup, type DiscoverGroup } from '@/features/groups/queries';
import { useUserPlace } from '@/features/home/use-user-place';
import { Skeleton } from '@/features/home/components/skeleton';

const G = v2Groups;

type Topic = 'hiking' | 'women' | 'food';
const TOPICS: { value: Topic; label: string }[] = [
  { value: 'hiking', label: 'Hiking' },
  { value: 'women', label: 'Women only' },
  { value: 'food', label: 'Food' },
];
const TOPIC_TAG: Record<Topic, string | null> = { hiking: 'hiking', women: null, food: 'food-walks' };

/**
 * Discover groups (1977:4443): public groups near the user's city first.
 * Search covers names, descriptions and interests. "Near me" keeps only the
 * user's city; topic chips narrow by interest or women only. Guests can browse;
 * Join asks them to log in.
 */
export default function DiscoverGroupsScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ q?: string }>();
  const { place } = useUserPlace();
  const { requireAccount } = useGuestGate();
  const join = useJoinPublicGroup();
  const [query, setQuery] = useState(params.q ?? '');
  const [nearMe, setNearMe] = useState(true);
  const [topic, setTopic] = useState<Topic | null>(null);
  const deferredQuery = useDeferredValue(query.trim());

  const city = place.city;
  const groups = useDiscoverGroups({
    city,
    query: deferredQuery,
    tag: topic ? TOPIC_TAG[topic] : null,
    womenOnly: topic === 'women',
    limit: 50,
  });
  const rows = (groups.data ?? []).filter((g) => !(nearMe && city) || g.destination_city === city);

  const onJoin = (g: DiscoverGroup) =>
    requireAccount('join', () =>
      join.mutate(
        { groupId: g.id },
        {
          onSuccess: (status) =>
            status === 'active'
              ? showToast(`You joined ${g.name}`, { label: 'Open', onPress: () => router.push({ pathname: '/group/[id]', params: { id: g.id } }) })
              : showToast(`Request sent. ${g.name} will let you know.`),
          onError: toastJoinError,
        },
      ),
    );
  const open = (g: DiscoverGroup) => {
    if (g.my_status === 'active') router.push({ pathname: '/group/[id]', params: { id: g.id } });
    else onJoin(g);
  };

  let body;
  if (groups.isPending) {
    body = [0, 1, 2].map((i) => <Skeleton key={i} width="100%" height={G.discoverPhoto + G.rowPadding * 2} radius={G.rowRadius} />);
  } else if (groups.isError) {
    body = <EmptyState title="Couldn’t load groups" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void groups.refetch() }} />;
  } else if (rows.length === 0) {
    const narrowed = Boolean(deferredQuery || topic || (nearMe && city));
    body = (
      <EmptyState
        title="No groups found"
        body={narrowed ? 'Try another search, or look beyond your city.' : 'No public groups yet. Start one and make it public.'}
        action={
          narrowed
            ? {
                label: 'Show all groups',
                onPress: () => {
                  setQuery('');
                  setTopic(null);
                  setNearMe(false);
                },
              }
            : { label: 'Create a group', onPress: () => requireAccount('join', () => router.push('/group/new')) }
        }
      />
    );
  } else {
    body = rows.map((g) => <DiscoverRow key={g.id} group={g} joining={join.isPending && join.variables?.groupId === g.id} onJoin={() => onJoin(g)} onPress={() => open(g)} />);
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingBottom: insets.bottom + v2Space.screenBottom, paddingHorizontal: v2Space.screenX }}
        refreshControl={<RefreshControl refreshing={groups.isRefetching} onRefresh={() => void groups.refetch()} />}
      >
        <BackButton />
        <PageTitle title="Discover groups" subtitle={city ? `Public groups near ${city}` : 'Public groups across Pakistan'} />
        <View style={styles.content}>
          <View style={styles.search}>
            <Icon name="v2-search" size={G.searchIcon} v2Color="muted" />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search hiking, food, women only…"
              placeholderTextColor={v2Colors.subtle}
              style={[v2TextStyle('body14SemiBold'), styles.input]}
              returnKeyType="search"
              autoCorrect={false}
              accessibilityLabel="Search groups"
              clearButtonMode="while-editing"
            />
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chips}>
            {city ? <ToggleChip label="Near me" on={nearMe} onPress={() => setNearMe((v) => !v)} /> : null}
            {TOPICS.map((t) => (
              <ToggleChip key={t.value} label={t.label} on={topic === t.value} onPress={() => setTopic((v) => (v === t.value ? null : t.value))} />
            ))}
          </ScrollView>
          {body}
        </View>
      </ScrollView>
    </View>
  );
}

function ToggleChip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      style={({ pressed }) => [styles.chip, on && styles.chipOn, pressed && styles.pressed]}
    >
      <V2Text variant="body14Bold" color={on ? 'lime' : 'dark'}>
        {label}
      </V2Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  content: { gap: G.blockGap },
  search: {
    height: G.searchHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: G.searchGap,
    paddingHorizontal: G.searchX,
    borderRadius: G.searchRadius,
    backgroundColor: v2Colors.card,
  },
  input: { flex: 1, color: v2Colors.dark, padding: 0 },
  bleed: { marginHorizontal: -v2Space.screenX },
  chips: { gap: G.chipGap, paddingHorizontal: v2Space.screenX },
  chip: { paddingHorizontal: G.chipX, paddingVertical: G.chipY, borderRadius: G.chipRadius, backgroundColor: v2Colors.card },
  chipOn: { backgroundColor: v2Colors.dark },
  pressed: { opacity: v2Opacity.pressed },
});
