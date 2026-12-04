import { localDateTimeToIso, v2GroupPlans } from '@moment/shared';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import type { PlanTask } from './queries';

// Checklist reminders (Checklist 1974:4044) are local notifications on the
// assignee's phone: 9 AM (Pakistan time) on a task's due date; tapping one
// opens that plan's Checklist. Nudging other people needs push notifications,
// which are mocked (features/plans/mock.ts).

const PREFIX = 'plan-task-';
const reminderId = (taskId: string) => `${PREFIX}${taskId}`;
const HOUR = `${String(v2GroupPlans.reminderHour).padStart(2, '0')}:00`;

let handlerSet = false;
/** Show reminders that fire while the app is open, too. */
function ensureHandler() {
  if (handlerSet) return;
  handlerSet = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

/** When a task's reminder goes off, or null when it is already past. */
export function reminderAt(dueOn: string, now: number): Date | null {
  const at = new Date(localDateTimeToIso(dueOn, HOUR));
  return at.getTime() > now ? at : null;
}

/**
 * Keep this plan's reminders in step with my open tasks that have a due date.
 * `ask`: ask for notification permission if it hasn't been answered yet.
 * Returns how many reminders are set.
 */
export async function syncTaskReminders(plan: { id: string; title: string; groupId: string }, tasks: PlanTask[], me: string | undefined, { ask = false } = {}): Promise<number> {
  ensureHandler();
  let perm = await Notifications.getPermissionsAsync();
  const wanted = tasks.filter((t) => !t.done_at && t.assignee_id === me && t.due_on);
  if (!perm.granted && ask && wanted.length && perm.canAskAgain) perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return 0;

  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const existing = new Set(scheduled.map((n) => n.identifier).filter((id) => id.startsWith(PREFIX)));
  const now = Date.now();
  let set = 0;
  for (const t of tasks) {
    const id = reminderId(t.id);
    if (existing.has(id)) await Notifications.cancelScheduledNotificationAsync(id);
    const at = wanted.includes(t) && t.due_on ? reminderAt(t.due_on, now) : null;
    if (!at) continue;
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: { title: plan.title, body: `${t.title} is due today`, data: { kind: 'plan-task', groupId: plan.groupId, planId: plan.id, taskId: t.id } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at },
    });
    set += 1;
  }
  return set;
}

/** Dev builds only: the same reminder in 5 seconds, to try tapping it. */
export async function sendTestReminder(plan: { id: string; title: string; groupId: string }, task: { id: string; title: string }) {
  ensureHandler();
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted && !(await Notifications.requestPermissionsAsync()).granted) return false;
  await Notifications.scheduleNotificationAsync({
    content: { title: plan.title, body: `${task.title} is due today`, data: { kind: 'plan-task', groupId: plan.groupId, planId: plan.id, taskId: task.id } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5 },
  });
  return true;
}

/**
 * Tapping a checklist reminder (also when it opened the app) goes to that
 * plan's Checklist. Mount once, under the root navigator.
 */
export function useReminderTaps() {
  const response = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!response || response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const data = response.notification.request.content.data as { kind?: unknown; groupId?: unknown; planId?: unknown } | null;
    if (data?.kind !== 'plan-task' || typeof data.groupId !== 'string' || typeof data.planId !== 'string') return;
    void Notifications.clearLastNotificationResponseAsync();
    router.push({ pathname: '/group/[id]/plans/[planId]/checklist', params: { id: data.groupId, planId: data.planId } });
  }, [response]);
}
