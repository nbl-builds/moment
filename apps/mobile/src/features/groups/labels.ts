import { toLocalDate, type GroupType } from '@moment/shared';
import type { IconName } from '@/components/ui/icons';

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
