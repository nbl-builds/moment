import { v2Colors, v2Space } from '@moment/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, EmptyState, PageTitle } from '@/components/v2';
import { useGroup } from '@/features/groups/queries';

/** Plans (Phase 8c): placeholder until plans, dates and paying together are built. */
export default function GroupPlansScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const group = useGroup(id);
  return (
    <ScrollView style={styles.screen} contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: v2Space.screenBottom }}>
      <BackButton />
      <PageTitle title="Plans" subtitle={group.data ? `${group.data.name} · trips and outings` : undefined} />
      <View style={styles.body}>
        <EmptyState
          title="Plans are coming soon"
          body="Turn a winning suggestion into a plan with dates, who's going and paying together. For now, vote on suggestions."
          action={{ label: 'See suggestions', onPress: () => router.navigate({ pathname: '/group/[id]/suggestions', params: { id } }) }}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  body: { marginTop: v2Space.stack },
});
