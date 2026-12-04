import { v2Colors, v2GroupPlans, v2Opacity, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { BackButton, BottomSheet, Button, EmptyState, V2Text } from '@/components/v2';
import { useSession } from '@/features/auth/use-session';
import { itemView } from '@/features/bucket-list/labels';
import { OptionRow } from '@/features/bucket-list/components/option-row';
import { coverSource, toAvatar } from '@/features/groups/components/people';
import { firstName } from '@/features/groups/labels';
import { useGroup, useMembership, useSuggestions } from '@/features/groups/queries';
import { useHideTabBarWhile } from '@/features/navigation/tab-bar-visibility';
import { DarkProgressCard, StepCard, TaskCheck } from '@/features/plans/components/plan-parts';
import { PlanCover } from '@/features/plans/components/plan-cover';
import { dateRange, decidedOption, optionPhoto, PLAN_KIND_META, planSteps, readiness, sortedTasks, tally, type StepKey } from '@/features/plans/labels';
import { useDecidePlan, useDeletePlan, useJoinPlan, usePlan, usePlanVote, useRefreshPlans, useSetPlanStatus, useUpdateTask, type Plan, type PlanOption } from '@/features/plans/queries';
import { api } from '@/lib/api';

const P = v2GroupPlans;

type Sheet = 'more' | 'add' | null;

/**
 * Plan detail (App Design 2 1973:4131): cover, "Plan is 60% ready", the
 * Booking, Payment and Checklist steps, and my tasks. While the group is
 * choosing, the shortlist to vote on sits above the steps.
 */
export default function PlanDetailScreen() {
  const insets = useSafeAreaInsets();
  const { id, planId } = useLocalSearchParams<{ id: string; planId: string }>();
  const me = useSession()?.user.id;
  const group = useGroup(id);
  const { active, isAdmin } = useMembership(group.data);
  const plan = usePlan(planId);
  const [now] = useState(() => Date.now());
  const [sheet, setSheet] = useState<Sheet>(null);
  useHideTabBarWhile(sheet !== null);

  const p = plan.data;
  if (!p || !group.data) {
    return (
      <View style={[styles.screen, styles.state, { paddingTop: insets.top + v2Space.headerTop }]}>
        <BackButton />
        {plan.isError || group.isError ? (
          <EmptyState title="Couldn’t open this plan" body="Check your connection and try again. It may also have been deleted." action={{ label: 'Try again', onPress: () => void Promise.all([plan.refetch(), group.refetch()]) }} />
        ) : (
          <ActivityIndicator color={v2Colors.dark} style={styles.spinner} accessibilityLabel="Loading" />
        )}
      </View>
    );
  }
  return <Detail plan={p} groupId={id} groupName={group.data.name} groupCover={group.data.cover_url} members={active} isAdmin={isAdmin} me={me} now={now} sheet={sheet} setSheet={setSheet} refetch={() => void plan.refetch()} refreshing={plan.isRefetching} />;
}

function Detail({
  plan: p,
  groupId,
  groupName,
  groupCover,
  members,
  isAdmin,
  me,
  now,
  sheet,
  setSheet,
  refetch,
  refreshing,
}: {
  plan: Plan;
  groupId: string;
  groupName: string;
  groupCover: string | null;
  members: ReturnType<typeof useMembership>['active'];
  isAdmin: boolean;
  me: string | undefined;
  now: number;
  sheet: Sheet;
  setSheet: (s: Sheet) => void;
  refetch: () => void;
  refreshing: boolean;
}) {
  const vote = usePlanVote(p.id);
  const decide = useDecidePlan(p.id);
  const updateTask = useUpdateTask(p.id);
  const join = useJoinPlan(p.id);
  const setStatus = useSetPlanStatus(p.id);
  const remove = useDeletePlan();
  const refresh = useRefreshPlans();
  const suggestions = useSuggestions(groupId, sheet === 'add');

  const profiles = new Map(members.map((m) => [m.user_id, m.profile]));
  const going = p.people.map((x) => profiles.get(x.user_id)).filter((x) => x !== null && x !== undefined);
  const amGoing = p.people.some((x) => x.user_id === me);
  const canManage = isAdmin || p.created_by === me;
  const decided = decidedOption(p);
  const voting = p.status === 'planning' && !decided;
  const steps = planSteps(p, me, now);
  const ready = readiness(steps);
  const myTasks = sortedTasks(p.tasks).filter((t) => t.assignee_id === me);
  const assigners = new Set(myTasks.map((t) => t.created_by).filter((c) => c && c !== me));
  const assigner = assigners.size === 1 ? profiles.get([...assigners][0] as string)?.display_name : null;
  const ranked = tally(p);
  const myVote = p.votes.find((v) => v.user_id === me)?.option_id ?? null;
  const leader = ranked[0] && ranked[0].votes > 0 ? ranked[0] : null;

  const goChecklist = () => router.push({ pathname: '/group/[id]/plans/[planId]/checklist', params: { id: groupId, planId: p.id } });
  const goSplit = () => router.push({ pathname: '/group/[id]/split/[planId]', params: { id: groupId, planId: p.id } });
  const book = () => router.push({ pathname: '/booking/new', params: { groupPlanId: p.id } });

  const onStep = (key: StepKey) => {
    if (key === 'checklist') return goChecklist();
    if (key === 'payment') return p.split ? goSplit() : showToast('Book first. Then everyone pays their share here.');
    if (p.status === 'booked' || p.status === 'completed') {
      if (p.booked_by === me && p.booking_id) return router.push({ pathname: '/reservation/[id]', params: { id: p.booking_id } });
      return decided?.listing && itemView({ id: decided.listing.id, listing: decided.listing, business: null })?.open();
    }
    if (decided) return book();
    showToast(p.options.length ? 'Vote on a place below' : 'Add a place to vote on');
  };

  const run = async (action: () => Promise<unknown>, done?: string) => {
    setSheet(null);
    try {
      await action();
      if (done) showToast(done);
    } catch (e) {
      Alert.alert('Something went wrong', e instanceof Error ? e.message : 'Please try again.');
    }
  };

  const confirmDelete = () => {
    setSheet(null);
    Alert.alert('Delete this plan?', 'Votes, the checklist and who paid are removed for everyone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () =>
          remove.mutate(p.id, {
            onSuccess: () => {
              showToast(`Deleted ${p.title}`);
              router.back();
            },
            onError: (e) => Alert.alert('Couldn’t delete', e.message),
          }),
      },
    ]);
  };

  const addable = (suggestions.data ?? []).filter((s) => s.listing && s.status !== 'dropped' && !p.options.some((o) => o.listing_id === s.listing?.id));
  const addOption = (listingId: string, title: string) =>
    void run(async () => {
      await api.plans.addOption(p.id, listingId);
      await refresh();
    }, `Added ${title}`);

  const cover = optionPhoto(decided ?? p.options[0]) ?? coverSource(groupCover);
  const when = dateRange(p.start_date, p.end_date);

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: v2Space.screenBottom }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refetch} tintColor={v2Colors.textOnDark} />}
      >
        <PlanCover
          title={p.title}
          kind={PLAN_KIND_META[p.kind].label}
          groupName={groupName}
          photo={cover}
          people={going.map(toAvatar)}
          caption={[when, `${going.length} going`].filter(Boolean).join(' · ')}
          onMore={() => setSheet('more')}
        />
        <View style={styles.sheet}>
          <DarkProgressCard title={`Plan is ${ready}% ready`} aside={`${steps.length} steps`} value={ready / 100} />

          {voting ? (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
                  {p.options.length ? 'Vote on a place' : 'No places yet'}
                </V2Text>
                <V2Text variant="body12Medium" color="muted">
                  {`${p.votes.length} of ${p.people.length} voted`}
                </V2Text>
              </View>
              {ranked.map(({ option, votes }) => (
                <OptionLine key={option.id} option={option} votes={votes} mine={myVote === option.id} onVote={() => vote.mutate(myVote === option.id ? null : option.id)} />
              ))}
              <View style={styles.cardActions}>
                <Button label="+ Add a place" variant="outline" size="compact" style={styles.flex} onPress={() => setSheet('add')} />
                {canManage && leader ? (
                  <Button
                    label="Go with the top pick"
                    accessibilityLabel={`Go with ${leader.option.listing?.title ?? 'the top pick'}`}
                    variant="dark"
                    size="compact"
                    style={styles.flex}
                    loading={decide.isPending}
                    onPress={() => decide.mutate(leader.option.id, { onSuccess: () => showToast(`${leader.option.listing?.title ?? 'It'} it is. Book it next.`) })}
                  />
                ) : null}
              </View>
            </View>
          ) : null}

          {steps.map((s, i) => (
            <StepCard key={s.key} step={s} index={i} onPress={() => onStep(s.key)} />
          ))}

          {myTasks.length ? (
            <View style={styles.card}>
              <View style={styles.cardHeader}>
                <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
                  Your tasks
                </V2Text>
                {assigner ? (
                  <V2Text variant="body12Medium" color="muted">
                    {`Assigned by ${firstName(assigner)}`}
                  </V2Text>
                ) : null}
              </View>
              {myTasks.map((t) => (
                <TaskCheck key={t.id} label={t.title} done={Boolean(t.done_at)} onToggle={() => updateTask.mutate({ taskId: t.id, done: !t.done_at })} />
              ))}
            </View>
          ) : null}

          {!amGoing && p.status === 'planning' ? (
            <View style={styles.joinRow}>
              <Button label="I’m in" variant="dark" size="compact" style={styles.flex} loading={join.isPending} onPress={() => join.mutate(true, { onSuccess: () => showToast(`You’re going to ${p.title}`) })} />
            </View>
          ) : null}
        </View>
      </ScrollView>

      <BottomSheet visible={sheet === 'more'} onRequestClose={() => setSheet(null)} title={p.title}>
        <OptionRow icon="v2-chat" title="Open group chat" onPress={() => { setSheet(null); router.navigate({ pathname: '/group/[id]/chat', params: { id: groupId } }); }} />
        {canManage && decided && p.status === 'planning' ? (
          <OptionRow icon="v2-pencil" title="Change the place" subtitle="Reopen voting" onPress={() => void run(() => decide.mutateAsync(null), 'Voting is open again')} />
        ) : null}
        {canManage && (p.status === 'planning' || p.status === 'booked') ? (
          <OptionRow icon="v2-calendar" title="Mark as done" subtitle="Moves it to past plans" onPress={() => void run(() => setStatus.mutateAsync('completed'), `${p.title} is done`)} />
        ) : null}
        {canManage && (p.status === 'completed' || p.status === 'cancelled') ? (
          <OptionRow icon="v2-calendar" title="Reopen plan" onPress={() => void run(() => setStatus.mutateAsync('planning'), 'Plan reopened')} />
        ) : null}
        {amGoing && p.status === 'planning' && p.created_by !== me ? (
          <OptionRow icon="v2-users" title="I’m out" subtitle="Leave this plan" onPress={() => void run(() => join.mutateAsync(false), `You left ${p.title}`)} />
        ) : null}
        {canManage && (p.status === 'planning' || p.status === 'booked') ? (
          <OptionRow icon="v2-trash" title="Call off plan" destructive onPress={() => void run(() => setStatus.mutateAsync('cancelled'), `${p.title} is called off`)} />
        ) : null}
        {canManage ? <OptionRow icon="v2-trash" title="Delete plan" destructive onPress={confirmDelete} /> : null}
      </BottomSheet>

      <BottomSheet visible={sheet === 'add'} onRequestClose={() => setSheet(null)} title="Add a place" subtitle="From your group’s suggestions">
        {suggestions.isPending ? (
          <ActivityIndicator color={v2Colors.dark} accessibilityLabel="Loading" />
        ) : suggestions.isError ? (
          <Pressable onPress={() => void suggestions.refetch()} accessibilityRole="button">
            <V2Text variant="body14Medium" color="orangeText">
              Couldn’t load your group’s suggestions. Tap to try again.
            </V2Text>
          </Pressable>
        ) : addable.length ? (
          addable.map((s) => (
            <OptionRow
              key={s.id}
              icon="v2-plus"
              title={s.listing?.title ?? 'Place'}
              subtitle={s.listing?.business.name}
              onPress={() => s.listing && addOption(s.listing.id, s.listing.title)}
            />
          ))
        ) : (
          <V2Text variant="body14Medium" color="muted">
            Nothing new to add. Suggest places on For you or from any listing, then add them here.
          </V2Text>
        )}
      </BottomSheet>
    </View>
  );
}

/** A place on the shortlist: photo, title, provider and votes, with "Vote" / "Your pick". */
function OptionLine({ option, votes, mine, onVote }: { option: PlanOption; votes: number; mine: boolean; onVote: () => void }) {
  const view = option.listing ? itemView({ id: option.listing.id, listing: option.listing, business: null }) : null;
  const photo = optionPhoto(option);
  const votesLabel = `${votes} ${votes === 1 ? 'vote' : 'votes'}`;
  return (
    <View style={styles.option}>
      <Pressable onPress={view?.open} accessibilityRole="button" accessibilityLabel={`${view?.title ?? 'Place'}, ${votesLabel}`} style={({ pressed }) => [styles.optionMain, pressed && styles.pressed]}>
        <View style={styles.optionPhoto}>{photo ? <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}</View>
        <View style={styles.lines}>
          <V2Text variant="body14Bold" color="dark" numberOfLines={1}>
            {view?.title ?? 'Place'}
          </V2Text>
          <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
            {[view?.price, votesLabel].filter(Boolean).join(' · ')}
          </V2Text>
        </View>
      </Pressable>
      <Pressable
        onPress={onVote}
        hitSlop={6}
        accessibilityRole="button"
        accessibilityLabel={mine ? `Take back your vote for ${view?.title ?? 'this place'}` : `Vote for ${view?.title ?? 'this place'}`}
        accessibilityState={{ selected: mine }}
        style={({ pressed }) => [styles.voteKey, { backgroundColor: mine ? v2Colors.lime : v2Colors.bg }, pressed && styles.pressed]}
      >
        <V2Text variant="body12Bold" color="dark">
          {mine ? '✓ Your pick' : 'Vote'}
        </V2Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  state: { paddingHorizontal: v2Space.screenX, gap: v2Space.stack },
  spinner: { marginTop: v2Space.titleTop },
  pressed: { opacity: v2Opacity.pressed },
  sheet: {
    marginTop: -P.sheetOverlap,
    paddingHorizontal: P.sheetX,
    paddingTop: P.sheetY,
    gap: P.sheetGap,
    borderTopLeftRadius: P.sheetRadius,
    borderTopRightRadius: P.sheetRadius,
    backgroundColor: v2Colors.bg,
  },
  card: { padding: P.tasksPadding, gap: P.tasksGap, borderRadius: P.cardRadius, backgroundColor: v2Colors.card },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: P.stepGap },
  cardActions: { flexDirection: 'row', gap: P.buttonGap },
  flex: { flex: 1 },
  lines: { flex: 1, gap: P.lineGap },
  option: { flexDirection: 'row', alignItems: 'center', gap: P.stepGap },
  optionMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: P.stepGap },
  optionPhoto: { width: P.optionPhoto, height: P.optionPhoto, borderRadius: P.optionPhotoRadius, overflow: 'hidden', backgroundColor: v2Colors.bg },
  voteKey: { paddingHorizontal: P.keyX, paddingVertical: P.keyY, borderRadius: P.keyRadius },
  joinRow: { flexDirection: 'row' },
});
