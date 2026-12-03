import { formatPrice, type Enums } from '@moment/shared';
import type { Business, MembershipPlan } from './queries';

// Display rules for the v2 listing pages (App Design 2: Business details
// 1990:3572, Solo pro profile 1991:3898, Membership details 1991:3758).

/** "98 bookings", "300+ bookings", "2,600+ bookings" (rounded down to hundreds from 100). */
export function bookingsText(count: number): string | null {
  if (count <= 0) return null;
  if (count < 100) return `${count} booking${count === 1 ? '' : 's'}`;
  return `${(Math.floor(count / 100) * 100).toLocaleString('en-US')}+ bookings`;
}

/** Service length as the rows show it: "45 min", "90 min", "2 hrs", "2 hrs 45 min". */
export function serviceDuration(minutes: number | null | undefined): string | null {
  if (!minutes || minutes <= 0) return null;
  if (minutes <= 90) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const h = `${hours} hr${hours === 1 ? '' : 's'}`;
  return rest ? `${h} ${rest} min` : h;
}

/** A service is a home visit when it says so, else when its provider comes to you. */
export function isHomeVisit(listing: { comes_to_you?: boolean | null }, business: { comes_to_you?: boolean | null }): boolean {
  return listing.comes_to_you ?? business.comes_to_you ?? false;
}

export const HOME_VISIT_LABEL = 'at your home';

/** Solo pros' service area: "F-10, F-11 and F-7" or "within 8 km of F-10". */
export function serviceAreaText(b: Pick<Business, 'service_areas' | 'service_radius_km'>, baseArea: string | null): string | null {
  const areas = b.service_areas ?? [];
  if (areas.length > 0) return areas.length === 1 ? areas[0]! : `${areas.slice(0, -1).join(', ')} and ${areas.at(-1)}`;
  if (b.service_radius_km) {
    const km = Number(b.service_radius_km);
    return `within ${Number.isInteger(km) ? km : km.toFixed(1)} km${baseArea ? ` of ${baseArea}` : ''}`;
  }
  return null;
}

const LANGUAGE_NAMES: Record<string, string> = { en: 'English', ur: 'Urdu', ar: 'Arabic', pa: 'Punjabi', ps: 'Pashto', sd: 'Sindhi' };
export const languageNames = (codes: readonly string[]) => codes.map((c) => LANGUAGE_NAMES[c] ?? c).join(', ');

// ---------------------------------------------------------------------------
// Hours (About 1991:3723)
// ---------------------------------------------------------------------------

type Hours = Business['hours'][number];
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "10:00:00" -> "10 AM", "14:30:00" -> "2:30 PM". */
function clock(time: string): string {
  const [h = 0, m = 0] = time.split(':').map(Number);
  const suffix = h >= 12 && h < 24 ? 'PM' : 'AM';
  const hour = h % 12 === 0 ? 12 : h % 12;
  return m ? `${hour}:${String(m).padStart(2, '0')} ${suffix}` : `${hour} ${suffix}`;
}

/** Day of the week (0 = Sunday) and minutes since midnight in the business's time zone. */
export function localNow(timezone: string, now = new Date()): { weekday: number; minutes: number } {
  try {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone: timezone, weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(now);
    const get = (type: string) => parts.find((p) => p.type === type)?.value ?? '';
    const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
    if (weekday >= 0) return { weekday, minutes: Number(get('hour')) * 60 + Number(get('minute')) };
  } catch {
    // No time zone data: fall through to Pakistan time (UTC+5, no daylight saving).
  }
  const pk = new Date(now.getTime() + 5 * 3_600_000);
  return { weekday: pk.getUTCDay(), minutes: pk.getUTCHours() * 60 + pk.getUTCMinutes() };
}

const toMinutes = (time: string) => {
  const [h = 0, m = 0] = time.split(':').map(Number);
  return h * 60 + m;
};

/** "Open now" from the business hours (a span past midnight counts for the evening it starts). */
export function isOpenNow(hours: readonly Hours[], timezone: string, now = new Date()): boolean {
  const { weekday, minutes } = localNow(timezone, now);
  const yesterday = (weekday + 6) % 7;
  return hours.some((h) => {
    const open = toMinutes(h.opens_at);
    const close = toMinutes(h.closes_at);
    if (close > open) return h.weekday === weekday && minutes >= open && minutes < close;
    return (h.weekday === weekday && minutes >= open) || (h.weekday === yesterday && minutes < close);
  });
}

function dayHours(hours: readonly Hours[], weekday: number): string {
  const spans = hours.filter((h) => h.weekday === weekday).sort((a, b) => a.opens_at.localeCompare(b.opens_at));
  return spans.length ? spans.map((h) => `${clock(h.opens_at)} to ${clock(h.closes_at)}`).join(', ') : 'Closed';
}

/**
 * Hours card rows: today first, then the days whose hours differ from the
 * usual ones, in week order from tomorrow. A week with the same hours every
 * day shows "Every day".
 */
export function hoursRows(hours: readonly Hours[], timezone: string, now = new Date()): { day: string; hours: string; today: boolean }[] {
  if (hours.length === 0) return [];
  const { weekday: today } = localNow(timezone, now);
  const byDay = WEEKDAYS.map((_, d) => dayHours(hours, d));
  const counts = new Map<string, number>();
  for (const h of byDay) if (h !== 'Closed') counts.set(h, (counts.get(h) ?? 0) + 1);
  const usual = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Closed';
  const rows = [{ day: 'Today', hours: byDay[today]!, today: true }];
  const others = [1, 2, 3, 4, 5, 6].map((i) => (today + i) % 7).filter((d) => byDay[d] !== usual);
  if (others.length === 0) rows.push({ day: 'Every day', hours: usual, today: false });
  else if (byDay[today] !== usual) rows.push({ day: 'Other days', hours: usual, today: false });
  for (const d of others) rows.push({ day: WEEKDAYS[d]!, hours: byDay[d]!, today: false });
  return rows;
}

// ---------------------------------------------------------------------------
// Memberships (1990:3866, 1991:3758)
// ---------------------------------------------------------------------------

/** "1 month", "1 year", "One time" (checkout summary). */
export const planPeriodLabel = (interval: MembershipPlan['interval']) =>
  interval === 'month' ? '1 month' : interval === 'year' ? '1 year' : 'One time';

/** "/ month", "/ year", "one time". */
export const planPer = (interval: Enums<'membership_interval'>) => (interval === 'one_time' ? 'one time' : `/ ${interval}`);

/** "Rs 8,000 / month". */
export const planPriceText = (plan: Pick<MembershipPlan, 'price_amount' | 'currency' | 'interval'>) =>
  `${formatPrice(plan.price_amount, { currency: plan.currency })} ${planPer(plan.interval)}`;

/** What a plan includes, from `benefits.perks` ("1x Haircut", "Unlimited spa visits", "10% off"). */
export function planIncluded(plan: Pick<MembershipPlan, 'benefits' | 'interval' | 'included_sessions' | 'discount_percent'>): { title: string; amount: string }[] {
  const perks = (plan.benefits as { perks?: unknown } | null)?.perks;
  const list = Array.isArray(perks) ? perks.filter((p): p is string => typeof p === 'string') : [];
  const per = plan.interval === 'one_time' ? 'in total' : `per ${plan.interval}`;
  const rows = list.map((p) => {
    const count = /^(\d+)\s*x\s*(.+)$/i.exec(p);
    if (count) return { title: count[2]!.trim(), amount: `${count[1]} ${per}` };
    const unlimited = /^unlimited\s+(.+)$/i.exec(p);
    if (unlimited) return { title: capitalise(unlimited[1]!.trim()), amount: 'Unlimited' };
    return { title: p, amount: 'Included' };
  });
  if (rows.length === 0 && plan.included_sessions) rows.push({ title: 'Sessions', amount: `${plan.included_sessions} ${per}` });
  if (plan.discount_percent && !list.some((p) => p.includes('%'))) rows.push({ title: 'Everything else you book', amount: `${plan.discount_percent}% off` });
  return rows;
}

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** One line for the plan rows: "2 facials a month". */
export function planSummary(plan: Pick<MembershipPlan, 'description' | 'benefits' | 'interval' | 'included_sessions' | 'discount_percent'>): string | null {
  if (plan.description) return plan.description;
  const parts = planIncluded(plan).map((r) => `${r.title}: ${r.amount.toLowerCase()}`);
  return parts.length ? parts.join(', ') : null;
}

// ---------------------------------------------------------------------------
// Reviews
// ---------------------------------------------------------------------------

/** "2 days ago", "3 weeks ago", ... */
export function timeAgo(iso: string, now = Date.now()) {
  const days = Math.floor((now - new Date(iso).getTime()) / 86_400_000);
  if (days <= 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  if (days < 30) return `${Math.floor(days / 7)} week${days < 14 ? '' : 's'} ago`;
  if (days < 365) return `${Math.floor(days / 30)} month${days < 60 ? '' : 's'} ago`;
  return `${Math.floor(days / 365)} year${days < 730 ? '' : 's'} ago`;
}

/** The word under the stars on Write a review (Figma shows "Great" for 4). */
export const RATING_WORDS = ['Tap a star to rate', 'Poor', 'Fair', 'Good', 'Great', 'Excellent'] as const;
