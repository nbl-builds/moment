import { v2Colors, v2GroupPlans, v2Space } from '@moment/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState, PageTitle, V2Text } from '@/components/v2';
import { useSession } from '@/features/auth/use-session';
import { coverSource } from '@/features/groups/components/people';
import { useGroup } from '@/features/groups/queries';
import { Skeleton } from '@/features/home/components/skeleton';
import { PastPlanRow, PlanCard, PlanHeader } from '@/features/plans/components/plan-parts';
import { cardMeta, cardPills, decidedOption, isPast, optionPhoto, pastLine, PLAN_KIND_META, planSteps, readiness, upcomingLine } from '@/features/plans/labels';
import { usePlans, type Plan } from '@/features/plans/queries';

const P = v2GroupPlans;

/**
 * Plans (App Design 2 1973:4017): the group's plans with how ready each is,
 * then past plans. "+" opens Create plan.
 */
export default function GroupPlansScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useSession()?.user.id;
  const group = useGroup(id);
  const plans = usePlans(id);
  const [now] = useState(() => Date.now());

  const all = plans.data ?? [];
  const upcoming = all.filter((p) => !isPast(p));
  const past = all.filter(isPast);
  const fallback = coverSource(group.data?.cover_url);
  const photo = (p: Plan) => optionPhoto(decidedOption(p) ?? p.options[0]) ?? fallback;
  const open = (p: Plan) => router.push({ pathname: '/group/[id]/plans/[planId]', params: { id, planId: p.id } });
  const create = () => router.push({ pathname: '/group/[id]/plan-new', params: { id } });

  let body;
  if (plans.isPending) {
    body = [0, 1].map((i) => <Skeleton key={i} width="100%" height={P.cardPhoto * 2 + P.cardPadding} radius={P.cardRadius} />);
  } else if (plans.isError) {
    body = <EmptyState title="Couldn’t load plans" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void plans.refetch() }} />;
  } else if (!all.length) {
    body = (
      <EmptyState
        title="No plans yet"
        body="Start a plan for a trip, a dinner or a day out. Everyone votes, books together and pays their share."
        action={{ label: 'Start a plan', onPress: create }}
      />
    );
  } else {
    body = (
      <>
        {upcoming.map((p) => (
          <PlanCard
            key={p.id}
            title={p.title}
            kind={PLAN_KIND_META[p.kind].label}
            photo={photo(p)}
            ready={readiness(planSteps(p, me, now))}
            meta={cardMeta(p)}
            pills={cardPills(p)}
            onPress={() => open(p)}
          />
        ))}
        {past.length ? (
          <View style={styles.past}>
            <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
              Past plans
            </V2Text>
            {past.map((p) => (
              <PastPlanRow key={p.id} title={p.title} line={pastLine(p)} photo={photo(p)} pill={p.status === 'cancelled' ? 'Called off' : 'Done'} onPress={() => open(p)} />
            ))}
          </View>
        ) : null}
      </>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: v2Space.screenBottom }}
      refreshControl={<RefreshControl refreshing={plans.isRefetching} onRefresh={() => void plans.refetch()} />}
    >
      <PlanHeader onAdd={create} addLabel="New plan" />
      <PageTitle title="Plans" subtitle={group.data ? upcomingLine(group.data.name, upcoming.length) : undefined} />
      <View style={styles.list}>{body}</View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  list: { gap: P.pageGap },
  past: { gap: P.formGap },
});
