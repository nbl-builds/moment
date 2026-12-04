import { formatPrice, formatTime, toLocalDate, type PlanKind } from '@moment/shared';
import type { PillVariant } from '@/components/v2';
import type { IconName } from '@/components/ui/icons';
import { daysUntil } from '@/features/groups/labels';
import { api } from '@/lib/api';
import type { ActivePlan, Plan, PlanTask } from './queries';

/** "What are you planning?" tiles (Create plan 1977:4167), in Figma order. */
export const PLAN_KIND_META: Record<PlanKind, { label: string; icon: IconName }> = {
  trip: { label: 'Trip', icon: 'v2-backpack' },
  dinner: { label: 'Dinner', icon: 'v2-heart' },
  event: { label: 'Event', icon: 'v2-diamond' },
  outing: { label: 'Outing', icon: 'v2-users' },
};
export const PLAN_KIND_ORDER: PlanKind[] = ['trip', 'dinner', 'event', 'outing'];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const parts = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return { y: y ?? 1970, m: (m ?? 1) - 1, d: d ?? 1 };
};

/** "18 to 20 Jul", "30 Jul to 2 Aug", "13 Dec"; null without dates. */
export function dateRange(start: string | null, end: string | null): string | null {
  if (!start) return null;
  const a = parts(start);
  if (!end || end.slice(0, 10) === start.slice(0, 10)) return `${a.d} ${MONTHS[a.m]}`;
  const b = parts(end);
  if (a.m === b.m && a.y === b.y) return `${a.d} to ${b.d} ${MONTHS[b.m]}`;
  return `${a.d} ${MONTHS[a.m]} to ${b.d} ${MONTHS[b.m]}`;
}

/** "18 Jul" for a single day (checklist due dates, the date fields). */
export const shortDate = (iso: string) => {
  const a = parts(iso);
  return `${a.d} ${MONTHS[a.m]}`;
};

/** "May" (past plans: "Completed in May"). */
export const monthName = (iso: string) => MONTHS_LONG[parts(iso).m] ?? '';

/** Listing photo for an option: its first image. */
export function optionPhoto(o: { listing: { media: { url: string; sort_order: number }[] } | null } | undefined) {
  const media = [...(o?.listing?.media ?? [])].sort((a, b) => a.sort_order - b.sort_order);
  const url = api.media.url(media[0]?.url);
  return url ? { uri: url } : null;
}

/** The option the group went with, else null. */
export const decidedOption = (p: Pick<Plan, 'options' | 'decided_option_id'>) => p.options.find((o) => o.id === p.decided_option_id) ?? null;

/** Votes per option, most first, and who voted. */
export function tally(p: Plan) {
  const counts = new Map<string, number>();
  for (const v of p.votes) counts.set(v.option_id, (counts.get(v.option_id) ?? 0) + 1);
  return p.options
    .map((o) => ({ option: o, votes: counts.get(o.id) ?? 0 }))
    .sort((a, b) => b.votes - a.votes || a.option.created_at.localeCompare(b.option.created_at));
}

/** Tasks in the order they were added. */
export const sortedTasks = (tasks: PlanTask[]) => [...tasks].sort((a, b) => a.created_at.localeCompare(b.created_at));

export interface SplitSummary {
  total: number;
  paid: number;
  count: number;
  /** One amount when every share is the same ("Rs 28,000 each"), else null. */
  each: number | null;
  mine: { amount: number; paid: boolean } | null;
  pending: string[];
}

export function splitSummary(p: Plan, me: string | undefined): SplitSummary | null {
  if (!p.split) return null;
  const shares = p.split.shares;
  const amounts = new Set(shares.map((s) => s.amount));
  const mine = shares.find((s) => s.user_id === me);
  return {
    total: p.split.total_amount,
    paid: shares.filter((s) => s.status === 'paid').length,
    count: shares.length,
    each: amounts.size === 1 ? (shares[0]?.amount ?? null) : null,
    mine: mine ? { amount: mine.amount, paid: mine.status === 'paid' } : null,
    pending: shares.filter((s) => s.status === 'pending').map((s) => s.user_id),
  };
}

export const paidLine = (s: Pick<SplitSummary, 'paid' | 'count'>) => `${s.paid} of ${s.count} paid`;

export const isPast = (p: Pick<Plan, 'status'>) => p.status === 'completed' || p.status === 'cancelled';

export type StepKey = 'booking' | 'payment' | 'checklist';
export interface PlanStep {
  key: StepKey;
  title: string;
  subtitle: string;
  done: boolean;
  /** 0 to 1, for the readiness bar. */
  progress: number;
  /** Key on the right: "Pay" (dark) or "View" / "Vote" / "Book" (grey). */
  action: { label: string; primary: boolean } | null;
}

/**
 * Plan detail steps (1973:4131): Booking, Payment, Checklist, with how far
 * each is. Readiness is their average ("Plan is 60% ready").
 */
export function planSteps(p: Plan, me: string | undefined, now: number): PlanStep[] {
  const decided = decidedOption(p);
  const going = p.people.length;
  const business = decided?.listing?.business.name;
  const days = p.start_date && p.end_date ? daysUntil(p.end_date, now) - daysUntil(p.start_date, now) + 1 : null;
  const openVotes = p.votes.length;

  const booking: PlanStep =
    p.status === 'booked' || p.status === 'completed'
      ? {
          key: 'booking',
          title: 'Booking',
          subtitle: [business ? `Booked with ${business}` : 'Booked', days && days > 1 ? `${days} days` : null].filter(Boolean).join(' · '),
          done: true,
          progress: 1,
          action: null,
        }
      : decided
        ? { key: 'booking', title: 'Booking', subtitle: `${decided.listing?.title ?? 'Decided'} · not booked yet`, done: false, progress: 0.5, action: { label: 'Book', primary: true } }
        : {
            key: 'booking',
            title: 'Pick a place',
            subtitle: p.options.length ? `Voting on ${p.options.length} ${p.options.length === 1 ? 'place' : 'places'} · ${openVotes} of ${going} voted` : 'Add places to vote on',
            done: false,
            progress: 0,
            action: { label: 'Vote', primary: false },
          };

  const split = splitSummary(p, me);
  const payment: PlanStep = split
    ? {
        key: 'payment',
        title: 'Payment',
        subtitle: [paidLine(split), split.each !== null ? `${formatPrice(split.each)} each` : null].filter(Boolean).join(' · '),
        done: split.paid === split.count,
        progress: split.count ? split.paid / split.count : 0,
        action: split.mine && !split.mine.paid ? { label: 'Pay', primary: true } : { label: 'View', primary: false },
      }
    : { key: 'payment', title: 'Payment', subtitle: 'Everyone pays their share after booking', done: false, progress: 0, action: null };

  const left = p.tasks.filter((t) => !t.done_at);
  const mineLeft = left.filter((t) => t.assignee_id === me).length;
  const checklist: PlanStep = {
    key: 'checklist',
    title: 'Checklist',
    subtitle: p.tasks.length
      ? left.length
        ? [`${left.length} ${left.length === 1 ? 'task' : 'tasks'} left`, mineLeft ? `${mineLeft} ${mineLeft === 1 ? 'is' : 'are'} yours` : null].filter(Boolean).join(' · ')
        : 'All done'
      : 'Add what to bring and who does what',
    done: p.tasks.length > 0 && left.length === 0,
    progress: p.tasks.length ? (p.tasks.length - left.length) / p.tasks.length : 0,
    action: { label: p.tasks.length ? 'View' : 'Add', primary: false },
  };
  return [booking, payment, checklist];
}

export const readiness = (steps: PlanStep[]) => Math.round((steps.reduce((s, x) => s + x.progress, 0) / Math.max(steps.length, 1)) * 100);

/** Status pills on a plan card (Plans 1973:4017). */
export function cardPills(p: Plan | ActivePlan): { label: string; variant: PillVariant }[] {
  const pills: { label: string; variant: PillVariant }[] = [];
  const booked = p.status === 'booked';
  pills.push(booked ? { label: 'Booked', variant: 'lime' } : { label: 'Not booked', variant: 'bg' });
  const shares = p.split?.shares ?? [];
  if (shares.length) pills.push({ label: paidLine({ paid: shares.filter((s) => s.status === 'paid').length, count: shares.length }), variant: 'bg' });
  const left = p.tasks.filter((t) => !t.done_at).length;
  if (left) pills.push({ label: `${left} ${left === 1 ? 'task' : 'tasks'} left`, variant: 'bg' });
  if (!booked && !p.decided_option_id && p.options.length > 1) pills.splice(0, 0, { label: 'Vote open', variant: 'orangeSoft' });
  return pills;
}

/** Second line on a plan card: "18 to 20 Jul · 4 going · Karakoram Treks", "13 Dec · voting on 3 places". */
export function cardMeta(p: Plan) {
  const when = dateRange(p.start_date, p.end_date) ?? 'No dates yet';
  const decided = decidedOption(p);
  if (!decided && p.options.length > 1) return `${when} · voting on ${p.options.length} places`;
  return [when, `${p.people.length} going`, decided?.listing?.business.name ?? p.place].filter(Boolean).join(' · ');
}

/** Past rows: "Completed in May · 4 went", "Called off · 3 were going". */
export function pastLine(p: Plan) {
  if (p.status === 'cancelled') return `Called off · ${p.people.length} were going`;
  const when = p.end_date ?? p.completed_at;
  return [when ? `Completed in ${monthName(when)}` : 'Completed', `${p.people.length} went`].join(' · ');
}

/** Plans page subtitle: "Uni Friends · 2 upcoming". */
export const upcomingLine = (groupName: string, upcoming: number) => `${groupName} · ${upcoming ? `${upcoming} upcoming` : 'nothing planned yet'}`;

/** "Leaving in 3 days", "Leaving today", "Started 2 days ago". */
export function leavingLabel(start: string | null, now: number) {
  if (!start) return 'No dates yet';
  const d = daysUntil(start, now);
  if (d > 1) return `Leaving in ${d} days`;
  if (d === 1) return 'Leaving tomorrow';
  if (d === 0) return 'Leaving today';
  return `Started ${-d} ${d === -1 ? 'day' : 'days'} ago`;
}

/** Today in Pakistan time, for date fields. */
export const today = (now: number) => toLocalDate(now);

/**
 * Groups home row for a group's live plans: "Vote open" when a plan's
 * shortlist is being voted on, else "1 plan"; the line names the plan; the
 * Coming up chip reads "3 of 4 paid".
 */
export function groupPlanActivity(plans: ActivePlan[]) {
  if (!plans.length) return null;
  const voting = plans.find((p) => !p.decided_option_id && p.options.length > 1 && p.status === 'planning');
  const withSplit = plans.find((p) => (p.split?.shares.length ?? 0) > 0);
  const shares = withSplit?.split?.shares ?? [];
  const paid = shares.length ? { paid: shares.filter((s) => s.status === 'paid').length, total: shares.length } : null;
  if (voting) {
    const titles = voting.options.map((o) => o.listing?.title).filter(Boolean).slice(0, 2);
    const left = Math.max(voting.people.length - voting.votes.length, 0);
    return {
      pill: { label: 'Vote open', variant: 'orangeSoft' as PillVariant },
      line: `${voting.title}: ${titles.join(' vs ')} · ${left ? `${left} ${left === 1 ? 'vote' : 'votes'} left` : 'everyone voted'}`,
      paid,
    };
  }
  const first = plans[0]!;
  return {
    pill: { label: plans.length === 1 ? '1 plan' : `${plans.length} plans`, variant: 'limeSoft' as PillVariant },
    line: [first.title, paid ? paidLine({ paid: paid.paid, count: paid.total }) : null].filter(Boolean).join(' · '),
    paid,
  };
}

/** Seats held until: "tomorrow, 9 PM", "today, 9 PM", "18 Jul, 9 PM"; null once past. */
export function holdLabel(holdUntil: string | null, now: number) {
  if (!holdUntil || new Date(holdUntil).getTime() <= now) return null;
  const day = toLocalDate(holdUntil);
  const d = daysUntil(day, now);
  return `${d === 0 ? 'today' : d === 1 ? 'tomorrow' : shortDate(day)}, ${formatTime(holdUntil)}`;
}
