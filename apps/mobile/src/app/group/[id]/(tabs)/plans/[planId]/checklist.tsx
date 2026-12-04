import { v2Colors, v2GroupInside, v2GroupPlans, v2Opacity, v2Space } from '@moment/shared';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { BackButton, Button, CheckboxBox, EmptyState, FilterChips, PageTitle, Pill, V2Text } from '@/components/v2';
import { useSession } from '@/features/auth/use-session';
import { toAvatar } from '@/features/groups/components/people';
import { firstName } from '@/features/groups/labels';
import { useGroup, useMembership } from '@/features/groups/queries';
import { Skeleton } from '@/features/home/components/skeleton';
import { useHideTabBarWhile } from '@/features/navigation/tab-bar-visibility';
import { DarkProgressCard, Face, SmallKey } from '@/features/plans/components/plan-parts';
import { TaskSheet, type TaskDraft } from '@/features/plans/components/task-sheet';
import { dateRange, leavingLabel, shortDate, sortedTasks } from '@/features/plans/labels';
import { sendPlanReminder } from '@/features/plans/mock';
import { useAddTask, usePlan, useRemoveTask, useUpdateTask, type PlanTask } from '@/features/plans/queries';
import { sendTestReminder, syncTaskReminders } from '@/features/plans/reminders';

const P = v2GroupPlans;
type Filter = 'all' | 'mine' | 'unassigned';
type Sheet = { mode: 'add' } | { mode: 'edit'; task: PlanTask } | null;

const EMPTY: TaskDraft = { title: '', assigneeId: null, dueOn: null };

/**
 * Checklist (App Design 2 1974:4044): "5 of 9 packed", All / Mine /
 * Unassigned, tasks with who's on them ("You", "Nudge", "Assign"), "+ Add
 * task" and "Remind all". My dated tasks get a local reminder at 9 AM.
 */
export default function ChecklistScreen() {
  const insets = useSafeAreaInsets();
  const { id, planId } = useLocalSearchParams<{ id: string; planId: string }>();
  const me = useSession()?.user.id;
  const group = useGroup(id);
  const { active } = useMembership(group.data);
  const plan = usePlan(planId);
  const update = useUpdateTask(planId);
  const add = useAddTask(planId);
  const removeTask = useRemoveTask();
  const [filter, setFilter] = useState<Filter>('all');
  const [sheet, setSheet] = useState<Sheet>(null);
  const [now] = useState(() => Date.now());
  useHideTabBarWhile(sheet !== null);

  const p = plan.data;
  const tasks = sortedTasks(p?.tasks ?? []);

  // Keep my reminders in step with my dated tasks (asks for permission once).
  const reminderKey = tasks.map((t) => `${t.id}:${t.assignee_id}:${t.due_on}:${Boolean(t.done_at)}`).join('|');
  useEffect(() => {
    if (!p || !reminderKey) return;
    syncTaskReminders({ id: p.id, title: p.title, groupId: p.group_id }, p.tasks, me, { ask: true }).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reminderKey captures what matters in p.tasks
  }, [reminderKey, me, p?.id, p?.title, p?.group_id]);

  const profiles = new Map(active.map((m) => [m.user_id, m.profile]));
  const people = active.flatMap((m) => (m.profile ? [{ id: m.user_id, name: m.profile.display_name }] : []));
  const mine = tasks.filter((t) => t.assignee_id === me);
  const unassigned = tasks.filter((t) => !t.assignee_id);
  const shown = filter === 'mine' ? mine : filter === 'unassigned' ? unassigned : tasks;
  const done = tasks.filter((t) => t.done_at).length;
  const othersOpen = [...new Set(tasks.filter((t) => !t.done_at && t.assignee_id && t.assignee_id !== me).map((t) => t.assignee_id as string))];

  const nudge = async (t: PlanTask) => {
    if (!t.assignee_id) return;
    await sendPlanReminder({ planId, userIds: [t.assignee_id], kind: 'task', taskId: t.id });
    showToast(`Nudged ${firstName(profiles.get(t.assignee_id)?.display_name)} about ${t.title}`);
  };
  const remindAll = async () => {
    if (!othersOpen.length) return showToast('Nobody else has anything left to do');
    await sendPlanReminder({ planId, userIds: othersOpen, kind: 'checklist' });
    showToast(`Reminded ${othersOpen.length} ${othersOpen.length === 1 ? 'person' : 'people'}`);
  };

  const save = (draft: TaskDraft) => {
    if (sheet?.mode === 'add') {
      add.mutate(draft, {
        onSuccess: () => {
          setSheet(null);
          showToast(`Added ${draft.title}`);
        },
        onError: (e) => Alert.alert('Couldn’t add the task', e.message),
      });
    } else if (sheet?.mode === 'edit') {
      update.mutate({ taskId: sheet.task.id, assigneeId: draft.assigneeId, dueOn: draft.dueOn }, { onError: (e) => Alert.alert('Couldn’t save', e.message) });
      setSheet(null);
    }
  };
  const remove = () => {
    if (sheet?.mode !== 'edit') return;
    const task = sheet.task;
    setSheet(null);
    removeTask.mutate(task.id, {
      onSuccess: () => showToast(`Deleted ${task.title}`),
      onError: (e) => Alert.alert('Couldn’t delete', e.message),
    });
  };

  let body;
  if (!p) {
    body = plan.isError ? (
      <EmptyState title="Couldn’t load the checklist" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void plan.refetch() }} />
    ) : (
      <>
        <Skeleton width="100%" height={P.button * 2} radius={P.darkRadius} />
        <Skeleton width="100%" height={P.button * 5} radius={P.cardRadius} />
      </>
    );
  } else {
    body = (
      <>
        <DarkProgressCard
          title={`${done} of ${tasks.length} ${p.kind === 'trip' ? 'packed' : 'done'}`}
          aside={p.status === 'completed' ? 'Done' : leavingLabel(p.start_date, now)}
          value={tasks.length ? done / tasks.length : 0}
        />
        <FilterChips
          chips={[
            { value: 'all', label: 'All' },
            { value: 'mine', label: `Mine (${mine.length})` },
            { value: 'unassigned', label: `Unassigned (${unassigned.length})` },
          ]}
          value={filter}
          onChange={setFilter}
          accessibilityLabel="Show tasks"
        />
        {shown.length ? (
          <View style={styles.list}>
            {shown.map((t, i) => (
              <TaskRow
                key={t.id}
                task={t}
                me={me}
                last={i === shown.length - 1}
                assignee={t.assignee_id ? (profiles.get(t.assignee_id) ?? null) : null}
                onToggle={() => update.mutate({ taskId: t.id, done: !t.done_at })}
                onOpen={() => setSheet({ mode: 'edit', task: t })}
                onAssign={() => update.mutate({ taskId: t.id, assigneeId: me ?? null }, { onSuccess: () => showToast(`${t.title} is yours`) })}
                onNudge={() => void nudge(t)}
              />
            ))}
          </View>
        ) : (
          <EmptyState
            title={filter === 'mine' ? 'Nothing on you' : filter === 'unassigned' ? 'Everything has someone' : 'No tasks yet'}
            body={filter === 'all' ? 'Add what to bring and who does what. Everyone in the plan can tick things off.' : undefined}
          />
        )}
        <View style={styles.buttons}>
          <Button label="+ Add task" variant="white" size="compact" style={styles.flex} onPress={() => setSheet({ mode: 'add' })} />
          <Button label="Remind all" variant="dark" size="compact" style={styles.flex} onPress={() => void remindAll()} />
        </View>
      </>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: v2Space.screenBottom }}
        refreshControl={<RefreshControl refreshing={plan.isRefetching} onRefresh={() => void plan.refetch()} />}
      >
        <BackButton />
        <PageTitle title="Checklist" subtitle={p ? [p.title, dateRange(p.start_date, p.end_date)].filter(Boolean).join(' · ') : undefined} />
        <View style={styles.content}>{body}</View>
      </ScrollView>
      <TaskSheet
        visible={sheet !== null}
        mode={sheet?.mode ?? 'add'}
        value={sheet?.mode === 'edit' ? { title: sheet.task.title, assigneeId: sheet.task.assignee_id, dueOn: sheet.task.due_on } : EMPTY}
        people={people}
        me={me}
        startDate={p?.start_date ?? null}
        busy={add.isPending}
        onSave={save}
        onDelete={sheet?.mode === 'edit' ? remove : undefined}
        onTestReminder={
          __DEV__ && sheet?.mode === 'edit' && p
            ? () => {
                const task = sheet.task;
                setSheet(null);
                void sendTestReminder({ id: p.id, title: p.title, groupId: p.group_id }, task).then((ok) =>
                  showToast(ok ? 'Reminder in 5 seconds. Lock the phone or leave the app, then tap it.' : 'Turn on notifications to get reminders'),
                );
              }
            : undefined
        }
        onClose={() => setSheet(null)}
      />
    </View>
  );
}

/** A task: checkbox, title (and due date), the assignee's face, and "You", "Nudge" or "Assign". */
function TaskRow({
  task: t,
  me,
  last,
  assignee,
  onToggle,
  onOpen,
  onAssign,
  onNudge,
}: {
  task: PlanTask;
  me: string | undefined;
  last: boolean;
  assignee: { id: string; display_name: string; avatar_url: string | null } | null;
  onToggle: () => void;
  onOpen: () => void;
  onAssign: () => void;
  onNudge: () => void;
}) {
  const done = Boolean(t.done_at);
  const isMine = t.assignee_id === me;
  return (
    <View style={[styles.row, !last && styles.divider]}>
      <Pressable onPress={onToggle} hitSlop={8} accessibilityRole="checkbox" accessibilityLabel={t.title} accessibilityState={{ checked: done }}>
        <CheckboxBox checked={done} size="lg" />
      </Pressable>
      <Pressable
        onPress={onOpen}
        accessibilityRole="button"
        accessibilityLabel={[t.title, assignee ? (isMine ? 'yours' : `${assignee.display_name}’s`) : 'not assigned', t.due_on ? `due ${shortDate(t.due_on)}` : null].filter(Boolean).join(', ')}
        accessibilityHint="Change who’s doing it or when"
        style={({ pressed }) => [styles.label, pressed && styles.pressed]}
      >
        <V2Text variant={done ? 'body14Medium' : 'body14SemiBold'} color={done ? 'muted' : 'dark'} numberOfLines={2}>
          {t.title}
        </V2Text>
        {t.due_on && !done ? (
          <V2Text variant="body12Medium" color="muted">
            {`Due ${shortDate(t.due_on)}`}
          </V2Text>
        ) : null}
      </Pressable>
      {assignee ? <Face person={toAvatar(assignee)} size={P.assigneeAvatar} /> : null}
      {isMine ? (
        <Pill label="You" variant="lime" />
      ) : !t.assignee_id ? (
        <SmallKey label="Assign" tone="lime" onPress={onAssign} accessibilityLabel={`Take ${t.title}`} />
      ) : !done ? (
        <SmallKey label="Nudge" tone="bg" onPress={onNudge} accessibilityLabel={`Nudge ${assignee?.display_name ?? 'them'} about ${t.title}`} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  flex: { flex: 1 },
  pressed: { opacity: v2Opacity.pressed },
  content: { gap: P.formGap },
  list: { paddingVertical: P.settingsY, borderRadius: P.cardRadius, backgroundColor: v2Colors.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: P.taskGap, paddingHorizontal: P.taskX, paddingVertical: P.taskY },
  divider: { borderBottomWidth: v2GroupInside.divider, borderBottomColor: v2Colors.rowDivider },
  label: { flex: 1, gap: P.lineGap },
  buttons: { flexDirection: 'row', gap: P.buttonGap },
});
