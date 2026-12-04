import { toLocalDate, type Enums } from '@moment/shared';
import { daysUntil } from '@/features/groups/labels';
import { dateRange } from '@/features/plans/labels';

// Display rules for Group Trips (Group Trips tab 1977:4327, Tour detail
// 2011:2582, Book seats 2012:2446, Seats booked 2012:2524, Trip group 2012:2588).

/** Who runs a trip: "Tour company" (grey pill) or "Local guide" for a solo guide (soft lime pill). */
export function runnerPill(type: Enums<'provider_type'>): { label: string; variant: 'bg' | 'limeSoft' } {
  return type === 'solo_pro' ? { label: 'Local guide', variant: 'limeSoft' } : { label: 'Tour company', variant: 'bg' };
}

/** "12 to 16 Jul", "30 Dec to 3 Jan" for a departure (local days). */
export const tripDates = (startsAt: string, endsAt: string) => dateRange(toLocalDate(startsAt), toLocalDate(endsAt)) ?? '';

/** Trip length in days, counting both ends ("5 days" for 12 to 16 Jul). */
export function tripDays(startsAt: string, endsAt: string): number {
  return Math.max(1, daysUntil(toLocalDate(endsAt), new Date(startsAt).getTime()) + 1);
}

/** "Hunza and Khunjerab, 5 days" (Tour detail title); day trips keep their title. Figma writes "and" in titles. */
export function tripHeadline(title: string, startsAt: string | null, endsAt: string | null): string {
  const name = title.replace(/ & /g, ' and ');
  if (!startsAt || !endsAt) return name;
  const days = tripDays(startsAt, endsAt);
  return days > 1 ? `${name}, ${days} days` : name;
}

/** Card title: "Skardu & Deosai, 6 days" (Group Trips tab keeps the "&"). */
export function tripCardTitle(title: string, startsAt: string, endsAt: string): string {
  const days = tripDays(startsAt, endsAt);
  return days > 1 ? `${title}, ${days} days` : title;
}

/** "Day 1", "Day 4 to 5"; null for steps without days (single-day trips show their own order). */
export function dayLabel(step: { day_from: number | null; day_to: number | null }, index: number): string {
  if (step.day_from === null) return `Stop ${index + 1}`;
  return step.day_to && step.day_to !== step.day_from ? `Day ${step.day_from} to ${step.day_to}` : `Day ${step.day_from}`;
}

/** "12 of 20 seats booked". */
export const seatsBookedLine = (booked: number, capacity: number) => `${booked} of ${capacity} seats booked`;

/** Half the seats gone: the seats card shows "Filling fast". */
export const isFillingFast = (booked: number, capacity: number) => capacity > 0 && booked / capacity >= 0.5 && booked < capacity;

/** "Ali, Sana and 10 others are going" from the first travellers and the seats booked. */
export function goingLine(firstNames: string[], seatsBooked: number): string | null {
  if (seatsBooked <= 0) return null;
  const named = firstNames.slice(0, 2);
  const others = Math.max(seatsBooked - named.length, 0);
  if (named.length === 0) return `${seatsBooked} ${seatsBooked === 1 ? 'person is' : 'people are'} going`;
  const names = named.join(named.length === 2 && others === 0 ? ' and ' : ', ');
  if (others === 0) return `${names} ${named.length === 1 ? 'is' : 'are'} going`;
  return `${names} and ${others} ${others === 1 ? 'other' : 'others'} are going`;
}

/** "Verified operator · 62 trips run" (solo guides: "Verified guide"). */
export function hostLine(host: { provider_type: Enums<'provider_type'>; is_verified: boolean }, tripsRun: number): string {
  const who = host.provider_type === 'solo_pro' ? 'guide' : 'operator';
  const verified = host.is_verified ? `Verified ${who}` : host.provider_type === 'solo_pro' ? 'Local guide' : 'Tour company';
  return tripsRun > 0 ? `${verified} · ${tripsRun} ${tripsRun === 1 ? 'trip' : 'trips'} run` : verified;
}

/** "NT" for Northern Trails, "DS" for Daniyal Shah. */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  return ((words[0]?.[0] ?? '') + (words[1]?.[0] ?? '')).toUpperCase() || '?';
}

/** Cancellation card copy for each policy (Tour detail "Cancellation"). */
export const CANCELLATION_COPY: Record<Enums<'cancellation_policy'>, string> = {
  flexible: 'Full refund up to 24 hours before the trip.',
  moderate: 'Full refund up to 7 days before the trip. 50% after that.',
  strict: 'Full refund up to 14 days before the trip. 50% up to 7 days, then no refund.',
  non_refundable: 'This trip can’t be refunded once booked.',
};

/** "Trip starts in 9 days", "Trip starts tomorrow", "Trip starts today", "On the trip". */
export function startsInLine(startsAt: string, endsAt: string, now: number): string {
  if (new Date(startsAt).getTime() <= now) return new Date(endsAt).getTime() > now ? 'You’re on the trip' : 'Trip finished';
  const days = daysUntil(toLocalDate(startsAt), now);
  if (days <= 0) return 'Trip starts today';
  if (days === 1) return 'Trip starts tomorrow';
  return `Trip starts in ${days} days`;
}

/** "Today, 10:15 AM", "Yesterday", "Tue", "12 Jul" for host updates. */
export function updateTime(iso: string, now: number, time: (iso: string) => string): string {
  const ago = -daysUntil(toLocalDate(iso), now);
  if (ago <= 0) return `Today, ${time(iso)}`;
  if (ago === 1) return 'Yesterday';
  const date = new Date(iso);
  if (ago < 7) return date.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'Asia/Karachi' });
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' });
}
