import { toLocalDate, type GroupType } from '@moment/shared';
import type { IconName } from '@/components/ui/icons';
import type { PillVariant } from '@/components/v2';

/** "What's it for?" tiles (Create group 1 1976:4226), in Figma order. */
export const GROUP_TYPE_META: Record<GroupType, { label: string; subtitle: string; icon: IconName }> = {
  trip_crew: { label: 'Trip crew', subtitle: 'Travel together', icon: 'v2-backpack' },
  family: { label: 'Family', subtitle: 'Events at home', icon: 'v2-home' },
  friends: { label: 'Friends', subtitle: 'Dinners, outings', icon: 'v2-users' },
  wedding: { label: 'Wedding', subtitle: 'Mehndi to walima', icon: 'v2-diamond' },
  fitness: { label: 'Fitness', subtitle: 'Gym and sports', icon: 'v2-activity' },
  study: { label: 'Study', subtitle: 'Tutors, courses', icon: 'v2-teacher' },
};

export const GROUP_TYPE_ORDER: GroupType[] = ['trip_crew', 'family', 'friends', 'wedding', 'fitness', 'study'];

export const typeLabel = (type: GroupType | null | undefined) => (type ? GROUP_TYPE_META[type].label : 'Group');

/** Interest picker sections (Create group 2 1976:4321), in Figma order. */
export const INTEREST_SECTIONS = [
  { key: 'outdoors', label: 'Outdoors', order: ['mountains', 'camping', 'lakes', 'hiking', 'road-trips', 'beaches'] },
  { key: 'food_fun', label: 'Food and fun', order: ['food-walks', 'bbq', 'cafes', 'dessert-spots', 'gaming'] },
  { key: 'culture', label: 'Culture', order: ['heritage', 'museums', 'shopping', 'photography'] },
] as const;

export interface InterestTag {
  id: string;
  slug: string;
  name: string;
  interest_group: string | null;
}

/** Tags grouped into the picker sections, in Figma order (new tags go last). */
export function interestSections(tags: InterestTag[]) {
  return INTEREST_SECTIONS.map((s) => {
    const order: readonly string[] = s.order;
    const rank = (slug: string) => (order.includes(slug) ? order.indexOf(slug) : order.length);
    return {
      key: s.key,
      label: s.label,
      tags: tags.filter((t) => t.interest_group === s.key).sort((a, b) => rank(a.slug) - rank(b.slug) || a.name.localeCompare(b.name)),
    };
  }).filter((s) => s.tags.length > 0);
}

/** "1 member", "1,240 members". */
export const memberCount = (n: number) => `${n.toLocaleString('en-US')} ${n === 1 ? 'member' : 'members'}`;

const dayNumber = (isoDate: string) => {
  const [y, m, d] = isoDate.split('-').map(Number);
  return Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1) / 86_400_000;
};

/** Whole days from today (Pakistan time) to a date; negative once it's past. */
export const daysUntil = (isoDate: string, now: number) => Math.round(dayNumber(isoDate) - dayNumber(toLocalDate(now)));

/** Hero pill: "Today", "Tomorrow", "In 3 days". */
export function inDaysLabel(isoDate: string, now: number) {
  const days = daysUntil(isoDate, now);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

/** Group a public group is about, for Discover rows ("1,240 members · weekend hikes"). */
export function discoverLine(g: { member_count: number; description: string | null }) {
  const about = g.description?.split(/[.,]/)[0]?.trim();
  return about ? `${memberCount(g.member_count)} · ${about.charAt(0).toLowerCase()}${about.slice(1)}` : memberCount(g.member_count);
}

/**
 * The code from what someone typed or pasted: an 8-character code ("CUZ7 SWAT",
 * any case), an invite link ("moment://group/join/CUZ7SWAT") or an old link
 * with the long token. The server matches either.
 */
export function parseInviteCode(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const last = /[/?#]/.test(trimmed) ? (trimmed.split(/[/?#]/).filter(Boolean).pop() ?? '') : trimmed;
  const code = last.replace(/[^a-zA-Z0-9]/g, '');
  return code.length >= 8 ? code : null;
}

/** Link the Invite button shares, with the short code; opens Join from invite. */
export const inviteLink = (code: string) => `moment://group/join/${code}`;

/** "Trip crew · 4 members" (Suggest to a group rows). */
export const typeAndCount = (type: GroupType | null | undefined, members: number) => `${typeLabel(type)} · ${memberCount(members)}`;

/** Members > "Who can join". */
export function whoCanJoin(g: { visibility: string; requires_approval: boolean; women_only: boolean }) {
  if (g.visibility === 'private') return 'Private, invite only';
  if (g.women_only) return 'Public, women only';
  return g.requires_approval ? 'Public, admins approve' : 'Public, anyone can join';
}

/** "Hamza", "Hamza and Fatima", "Hamza, Fatima and 2 more". */
export function namesLine(names: string[]) {
  const first = names.map((n) => n.split(' ')[0] ?? n);
  if (first.length <= 1) return first[0] ?? '';
  if (first.length === 2) return `${first[0]} and ${first[1]}`;
  return `${first[0]}, ${first[1]} and ${first.length - 2} more`;
}

/** Suggestion counts: yes, no, and members who haven't voted. */
export function tally(votes: { user_id: string; vote: string }[], memberIds: string[]) {
  const members = new Set(memberIds);
  const counted = votes.filter((v) => members.has(v.user_id));
  const yes = counted.filter((v) => v.vote === 'yes').length;
  const no = counted.filter((v) => v.vote === 'no').length;
  return { yes, no, waiting: Math.max(memberIds.length - yes - no, 0), total: memberIds.length };
}

/** "1 yes · 2 no · 1 waiting". */
export const tallyLine = (t: { yes: number; no: number; waiting: number }) =>
  [`${t.yes} yes`, `${t.no} no`, t.waiting ? `${t.waiting} waiting` : null].filter(Boolean).join(' · ');

/** First name for chat and notes ("Hamza Malik" -> "Hamza"). */
export const firstName = (name: string | null | undefined) => (name ?? '').trim().split(/\s+/)[0] || 'Someone';

/** A suggestion's title: the listing, or the provider. */
export const suggestionTitle = (s: { listing: { title: string } | null; business: { name: string } | null }) => s.listing?.title ?? s.business?.name ?? 'Suggestion';

/**
 * "Voting now" from a group's open suggestions (newest first): "Fairy Meadows
 * vs Naran · 2 votes left". Null when nothing is open.
 */
export function votingActivity(open: { title: string; voters: number }[], members: number): { pill: { label: string; variant: PillVariant }; line: string } | null {
  const [first, second] = open;
  if (!first) return null;
  const left = Math.max(members - first.voters, 0);
  const what = second ? `${first.title} vs ${second.title}` : first.title;
  return { pill: { label: 'Voting now', variant: 'orangeSoft' }, line: left ? `${what} · ${left} ${left === 1 ? 'vote' : 'votes'} left` : `${what} · everyone voted` };
}
