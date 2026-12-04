import type { RealtimeChannel } from '@supabase/supabase-js';
import type { Enums } from '../types';
import type { CreatePlanInput, PlanTaskInput } from '../validation/social';
import { createPlanSchema, planTaskSchema } from '../validation/social';
import { LISTING_CARD_SELECT } from './catalog';
import { requireUserId, unwrap, unwrapRequired, type MomentSupabaseClient } from './errors';

// Group plans (App Design 2: Plans 1973:4017, Plan detail 1973:4131, Create
// plan 1977:4167, Checklist 1974:4044, Split payment 1974:4167). Payments are
// mocked: `payShare` records the provider name and ref and calls no provider.

/**
 * One plan with everything the Plans screens show. People are user ids; the
 * group's members carry the profiles. Clients sort tasks and listing media.
 */
export const PLAN_SELECT = `
  id, group_id, created_by, kind, title, place, start_date, end_date, status, split_equally, decided_option_id,
  booking_id, booked_by, booked_at, completed_at, created_at,
  people:group_plan_people(user_id),
  options:group_plan_options!group_plan_options_plan_id_fkey(id, listing_id, added_by, created_at, listing:listings(${LISTING_CARD_SELECT})),
  votes:group_plan_votes(user_id, option_id),
  tasks:group_plan_tasks(id, title, assignee_id, due_on, done_at, done_by, created_by, created_at),
  split:group_plan_splits(id, total_amount, currency, mode, hold_until, booking_id,
    shares:group_plan_shares(user_id, amount, status, paid_at, paid_by))
` as const;

/** Lighter rows for Groups home: what is going on in each group. */
const PLAN_SUMMARY_SELECT = `
  id, group_id, kind, title, start_date, end_date, status, decided_option_id, created_at,
  people:group_plan_people(user_id),
  options:group_plan_options!group_plan_options_plan_id_fkey(id, listing:listings(title, media:listing_media(url, sort_order))),
  votes:group_plan_votes(user_id),
  tasks:group_plan_tasks(id, done_at),
  split:group_plan_splits(shares:group_plan_shares(user_id, status))
` as const;

export type PlanStatus = Enums<'group_plan_status'>;

export function createPlansApi(db: MomentSupabaseClient) {
  return {
    /** A group's plans, newest first (Plans 1973:4017). */
    list: (groupId: string) =>
      unwrap(
        db
          .from('group_plans')
          .select(PLAN_SELECT)
          .eq('group_id', groupId)
          .order('created_at', { ascending: false }),
      ),

    /** One plan (Plan detail, Checklist, Split payment). */
    get: (planId: string) =>
      unwrapRequired(
        db
          .from('group_plans')
          .select(PLAN_SELECT)
          .eq('id', planId)
          .maybeSingle(),
        'Plan',
      ),

    /** Groups home: live plans (not completed or cancelled) in these groups, for "3 of 4 paid" and "Vote open". */
    active: (groupIds: string[]) =>
      groupIds.length
        ? unwrap(
            db
              .from('group_plans')
              .select(PLAN_SUMMARY_SELECT)
              .in('group_id', groupIds)
              .in('status', ['planning', 'booked'])
              .order('created_at', { ascending: false }),
          )
        : Promise.resolve([]),

    /** Create plan: returns the new plan's id. */
    create: (input: CreatePlanInput) => {
      const form = createPlanSchema.parse(input);
      return unwrap(
        db.rpc('create_group_plan', {
          p_group_id: form.groupId,
          p_kind: form.kind,
          p_title: form.title,
          p_place: form.place ?? undefined,
          p_start_date: form.startDate ?? undefined,
          p_end_date: form.endDate ?? undefined,
          p_people: form.people,
          p_with_checklist: form.withChecklist,
          p_listing_ids: form.listingIds,
          p_suggestion_id: form.suggestionId ?? undefined,
          p_split_equally: form.splitEqually,
        }),
      );
    },

    /** Vote for an option on the shortlist; null takes the vote back. */
    vote: async (planId: string, optionId: string | null) => {
      const userId = await requireUserId(db);
      if (optionId === null) return unwrap(db.from('group_plan_votes').delete().eq('plan_id', planId).eq('user_id', userId));
      return unwrap(db.from('group_plan_votes').upsert({ plan_id: planId, user_id: userId, option_id: optionId }, { onConflict: 'plan_id,user_id' }));
    },

    /** Add a listing to the shortlist while voting is open. */
    addOption: async (planId: string, listingId: string) => {
      const userId = await requireUserId(db);
      return unwrap(db.from('group_plan_options').insert({ plan_id: planId, listing_id: listingId, added_by: userId }).select('id').single());
    },

    removeOption: (optionId: string) => unwrap(db.from('group_plan_options').delete().eq('id', optionId)),

    /** The plan's creator or an admin picks the option the group goes with (null reopens voting). */
    decide: (planId: string, optionId: string | null) =>
      unwrap(db.rpc('decide_group_plan_option', { p_plan_id: planId, p_option_id: optionId as string })),

    /** "I'm in" / "I'm out" before the plan is booked. */
    join: async (planId: string) => {
      const userId = await requireUserId(db);
      return unwrap(db.from('group_plan_people').insert({ plan_id: planId, user_id: userId }));
    },
    leave: async (planId: string) => {
      const userId = await requireUserId(db);
      return unwrap(db.from('group_plan_people').delete().eq('plan_id', planId).eq('user_id', userId));
    },

    /** After booking for the group (create_booking with the group id): link it and open the split. Returns the split id. */
    linkBooking: (planId: string, bookingId: string) =>
      unwrap(db.rpc('link_group_plan_booking', { p_plan_id: planId, p_booking_id: bookingId })),

    /** "Split equally" or "Custom amounts" ({ userId: minor units }) for the shares not paid yet. */
    setSplit: (planId: string, mode: 'equal' | 'custom', amounts?: Record<string, number>) =>
      unwrap(db.rpc('set_group_plan_split', { p_plan_id: planId, p_mode: mode, p_amounts: amounts })),

    /**
     * "Pay my share" (or an admin covers someone's). MOCK provider: pass the
     * provider name and its transaction ref once a real provider exists.
     */
    payShare: (planId: string, { userId, provider = 'mock', providerRef }: { userId?: string; provider?: string; providerRef?: string } = {}) =>
      unwrap(
        db.rpc('pay_group_plan_share', {
          p_plan_id: planId,
          p_user_id: userId,
          p_provider: provider,
          p_provider_ref: providerRef,
        }),
      ),

    /** Mark done, call off, or reopen. The creator or an admin. */
    setStatus: (planId: string, status: PlanStatus) => unwrap(db.rpc('set_group_plan_status', { p_plan_id: planId, p_status: status })),

    remove: (planId: string) => unwrap(db.from('group_plans').delete().eq('id', planId)),

    /** Checklist: "+ Add task". */
    addTask: async (planId: string, input: PlanTaskInput) => {
      const userId = await requireUserId(db);
      const task = planTaskSchema.parse(input);
      return unwrap(
        db
          .from('group_plan_tasks')
          .insert({ plan_id: planId, title: task.title, assignee_id: task.assigneeId, due_on: task.dueOn, created_by: userId })
          .select('id')
          .single(),
      );
    },

    /** Tick, untick, assign ("Assign", "You") or set the due date. */
    updateTask: (taskId: string, patch: { done?: boolean; assigneeId?: string | null; dueOn?: string | null; title?: string }) =>
      unwrap(
        db
          .from('group_plan_tasks')
          .update({
            ...(patch.done === undefined ? {} : { done_at: patch.done ? new Date().toISOString() : null }),
            ...(patch.assigneeId === undefined ? {} : { assignee_id: patch.assigneeId }),
            ...(patch.dueOn === undefined ? {} : { due_on: patch.dueOn }),
            ...(patch.title === undefined ? {} : { title: patch.title.trim() }),
          })
          .eq('id', taskId),
      ),

    removeTask: (taskId: string) => unwrap(db.from('group_plan_tasks').delete().eq('id', taskId)),

    /**
     * Live plan changes in a group (votes, the shortlist, the decided option,
     * status, booking and paid shares) over the private `group:<id>` channel,
     * authorised by RLS on realtime.messages. Calls `onChange` with the plan id
     * to refetch. Returns a function that leaves the channel.
     */
    subscribe: (groupId: string, onChange: (e: { planId: string }) => void): (() => void) => {
      let channel: RealtimeChannel | undefined;
      let closed = false;
      void db.realtime.setAuth().then(() => {
        if (closed) return;
        channel = db
          .channel(`group:${groupId}`, { config: { private: true } })
          .on('broadcast', { event: 'plan' }, ({ payload }) => {
            const id = (payload as { id?: string }).id;
            if (id) onChange({ planId: id });
          })
          .subscribe();
      });
      return () => {
        closed = true;
        if (channel) void db.removeChannel(channel);
      };
    },
  };
}
