import type { CreatePlanInput, PlanStatus, PlanTaskInput } from '@moment/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { useSession } from '@/features/auth/use-session';
import { api } from '@/lib/api';

export type Plan = Awaited<ReturnType<typeof api.plans.get>>;
export type PlanOption = Plan['options'][number];
export type PlanTask = Plan['tasks'][number];
export type PlanShare = NonNullable<Plan['split']>['shares'][number];
export type ActivePlan = Awaited<ReturnType<typeof api.plans.active>>[number];

export const planKeys = {
  all: ['plans'] as const,
  list: (groupId: string) => ['plans', 'list', groupId] as const,
  detail: (planId: string) => ['plans', 'detail', planId] as const,
  active: (groupIds: string) => ['plans', 'active', groupIds] as const,
};

/** A group's plans, newest first. */
export function usePlans(groupId: string | undefined) {
  const me = useSession()?.user.id;
  return useQuery({ queryKey: [...planKeys.list(groupId ?? ''), me], queryFn: () => api.plans.list(groupId as string), enabled: Boolean(groupId && me) });
}

/** One plan; starts from the list when it is already loaded. */
export function usePlan(planId: string | undefined) {
  const me = useSession()?.user.id;
  return useQuery({ queryKey: [...planKeys.detail(planId ?? ''), me], queryFn: () => api.plans.get(planId as string), enabled: Boolean(planId && me) });
}

/** Live plans in my groups (Groups home "3 of 4 paid", "Vote open"). */
export function useActivePlans(groupIds: string[]) {
  const ids = [...groupIds].sort().join(',');
  return useQuery({
    queryKey: planKeys.active(ids),
    queryFn: () => api.plans.active(ids ? ids.split(',') : []),
    enabled: ids.length > 0,
    placeholderData: (prev) => prev,
  });
}

/**
 * Live plans in a group: votes, the decided option, bookings and paid shares
 * from other members refresh the plan screens (and Groups home). Bursts (a
 * booking opens four shares) refresh once.
 */
export function usePlansLive(groupId: string | undefined) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (!groupId) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const leave = api.plans.subscribe(groupId, () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => void queryClient.invalidateQueries({ queryKey: planKeys.all }), 250);
    });
    return () => {
      if (timer) clearTimeout(timer);
      leave();
    };
  }, [groupId, queryClient]);
}

/** Refresh every plan query after a change. */
export function useRefreshPlans() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: planKeys.all });
}

export function useCreatePlan() {
  const refresh = useRefreshPlans();
  return useMutation({ mutationFn: (input: CreatePlanInput) => api.plans.create(input), onSettled: () => refresh() });
}

/** Change one plan in every cached copy (detail and lists) for instant feedback. */
function usePatchPlan() {
  const queryClient = useQueryClient();
  return async (planId: string, patch: (p: Plan) => Plan) => {
    await queryClient.cancelQueries({ queryKey: planKeys.all });
    const before = queryClient.getQueriesData<Plan | Plan[]>({ queryKey: planKeys.all });
    queryClient.setQueriesData<Plan | Plan[]>({ queryKey: ['plans', 'detail', planId] }, (old) => (old && !Array.isArray(old) ? patch(old) : old));
    queryClient.setQueriesData<Plan | Plan[]>({ queryKey: ['plans', 'list'] }, (old) => (Array.isArray(old) ? old.map((p) => (p.id === planId ? patch(p) : p)) : old));
    return () => before.forEach(([key, data]) => queryClient.setQueryData(key, data));
  };
}

/** Vote for an option (null takes it back), shown at once. */
export function usePlanVote(planId: string) {
  const me = useSession()?.user.id;
  const patch = usePatchPlan();
  const refresh = useRefreshPlans();
  return useMutation({
    mutationFn: (optionId: string | null) => api.plans.vote(planId, optionId),
    onMutate: (optionId) =>
      patch(planId, (p) => ({
        ...p,
        votes: [...p.votes.filter((v) => v.user_id !== me), ...(optionId && me ? [{ user_id: me, option_id: optionId }] : [])],
      })),
    onError: (_e, _v, undo) => undo?.(),
    onSettled: () => refresh(),
  });
}

export function useDecidePlan(planId: string) {
  const refresh = useRefreshPlans();
  return useMutation({ mutationFn: (optionId: string | null) => api.plans.decide(planId, optionId), onSettled: () => refresh() });
}

export function useJoinPlan(planId: string) {
  const refresh = useRefreshPlans();
  return useMutation({ mutationFn: (going: boolean) => (going ? api.plans.join(planId) : api.plans.leave(planId)), onSettled: () => refresh() });
}

/** Tick, assign or re-date a task, shown at once. */
export function useUpdateTask(planId: string) {
  const me = useSession()?.user.id;
  const patch = usePatchPlan();
  const refresh = useRefreshPlans();
  return useMutation({
    mutationFn: ({ taskId, ...change }: { taskId: string; done?: boolean; assigneeId?: string | null; dueOn?: string | null }) => api.plans.updateTask(taskId, change),
    onMutate: ({ taskId, done, assigneeId, dueOn }) =>
      patch(planId, (p) => ({
        ...p,
        tasks: p.tasks.map((t) =>
          t.id !== taskId
            ? t
            : {
                ...t,
                ...(done === undefined ? {} : { done_at: done ? new Date().toISOString() : null, done_by: done ? (me ?? null) : null }),
                ...(assigneeId === undefined ? {} : { assignee_id: assigneeId }),
                ...(dueOn === undefined ? {} : { due_on: dueOn }),
              },
        ),
      })),
    onError: (_e, _v, undo) => undo?.(),
    onSettled: () => refresh(),
  });
}

export function useAddTask(planId: string) {
  const refresh = useRefreshPlans();
  return useMutation({ mutationFn: (task: PlanTaskInput) => api.plans.addTask(planId, task), onSettled: () => refresh() });
}

export function useRemoveTask() {
  const refresh = useRefreshPlans();
  return useMutation({ mutationFn: (taskId: string) => api.plans.removeTask(taskId), onSettled: () => refresh() });
}

export function useSetSplit(planId: string) {
  const refresh = useRefreshPlans();
  return useMutation({
    mutationFn: ({ mode, amounts }: { mode: 'equal' | 'custom'; amounts?: Record<string, number> }) => api.plans.setSplit(planId, mode, amounts),
    onSettled: () => refresh(),
  });
}

export function useSetPlanStatus(planId: string) {
  const refresh = useRefreshPlans();
  return useMutation({ mutationFn: (status: PlanStatus) => api.plans.setStatus(planId, status), onSettled: () => refresh() });
}

export function useDeletePlan() {
  const refresh = useRefreshPlans();
  return useMutation({ mutationFn: (planId: string) => api.plans.remove(planId), onSettled: () => refresh() });
}
