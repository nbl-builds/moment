import { getZonedParts, type DateInput } from '@moment/shared';
import type { PillVariant } from '@/components/v2';
import { clock } from '@/features/booking/format';
import type { BookingRow } from './queries';
import type { BookingStatus } from './status';

// Display rules for the v2 Bookings tab (1995:3182) and its Filter sheet (1995:3393).

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export type BookingsSegment = 'upcoming' | 'past' | 'cancelled';

export const SEGMENTS = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
  { value: 'cancelled', label: 'Cancelled' },
] as const satisfies readonly { value: BookingsSegment; label: string }[];

export type BookingsFilter = 'all' | 'shops' | 'solo' | 'trips' | 'month';

/** Filter sheet options. "Last 30 days" reads "Next 30 days" on Upcoming. */
export function filterOptions(segment: BookingsSegment): { value: BookingsFilter; label: string }[] {
  return [
    { value: 'all', label: 'All bookings' },
    { value: 'shops', label: 'Shops' },
    { value: 'solo', label: 'Solo pros' },
    { value: 'trips', label: 'Group trips' },
    { value: 'month', label: segment === 'upcoming' ? 'Next 30 days' : 'Last 30 days' },
  ];
}

export const filterLabel = (segment: BookingsSegment, filter: BookingsFilter) => filterOptions(segment).find((o) => o.value === filter)?.label ?? 'Filter';

const MONTH_MS = 30 * 86_400_000;

/** A group trip: a tour company's listing, or an experience (Phase 9 trips). */
export const isTrip = (b: { business: { provider_type: string }; listing: { type: string } }) => b.business.provider_type === 'tour_company' || b.listing.type === 'experience';

export const isCancelled = (status: BookingStatus) => status === 'cancelled_by_consumer' || status === 'cancelled_by_business';

/** Which tab a booking shows under. Upcoming: pending or confirmed and not over yet. */
export function segmentOf(b: Pick<BookingRow, 'status' | 'ends_at'>, now: number): BookingsSegment {
  if (isCancelled(b.status)) return 'cancelled';
  if ((b.status === 'pending' || b.status === 'confirmed') && new Date(b.ends_at).getTime() >= now) return 'upcoming';
  return 'past';
}

export function matchesFilter(b: BookingRow, filter: BookingsFilter, now: number): boolean {
  switch (filter) {
    case 'shops':
      return !isTrip(b) && b.business.provider_type === 'shop';
    case 'solo':
      return !isTrip(b) && b.business.provider_type === 'solo_pro';
    case 'trips':
      return isTrip(b);
    case 'month':
      return Math.abs(new Date(b.starts_at).getTime() - now) <= MONTH_MS;
    default:
      return true;
  }
}

/** Status pill on a row: Pending orange, Confirmed lime, Group trip lime (1995:3455 / 3463), past ones grey. */
export function rowPill(b: BookingRow): { label: string; variant: PillVariant } {
  switch (b.status) {
    case 'pending':
      return { label: 'Pending', variant: 'orangeSoft' };
    case 'confirmed':
      return { label: isTrip(b) ? 'Group trip' : 'Confirmed', variant: 'limeSoft' };
    case 'completed':
      return { label: 'Completed', variant: 'bg' };
    case 'no_show':
      return { label: 'Missed', variant: 'orangeSoft' };
    case 'cancelled_by_business':
      return { label: `Cancelled by ${isTrip(b) ? 'organiser' : b.business.provider_type === 'solo_pro' ? 'pro' : 'shop'}`, variant: 'bg' };
    default:
      return { label: 'Cancelled', variant: 'bg' };
  }
}

/** "Wed 28 Jan" (Pakistan time). */
export function dayMonth(input: DateInput): string {
  const p = getZonedParts(input);
  return `${DAYS[p.weekday]} ${p.day} ${MONTHS[p.month - 1]}`;
}

/** Row meta: "Wed 28 Jan · Zen Spa", trips "18 Jul · 4 seats" (1995:3458 / 3466). */
export function rowMeta(b: BookingRow): string {
  if (isTrip(b)) {
    const p = getZonedParts(b.starts_at);
    return `${p.day} ${MONTHS[p.month - 1]} · ${b.guest_count} seat${b.guest_count === 1 ? '' : 's'}`;
  }
  return `${dayMonth(b.starts_at)} · ${b.business.name}`;
}

/** Next booking card: "Glow Studio · Sat 24 Jan, 3:00 PM". */
export const heroSubtitle = (b: BookingRow) => `${b.business.name} · ${dayMonth(b.starts_at)}, ${clock(b.starts_at)}`;

const dayNumber = (input: DateInput) => {
  const p = getZonedParts(input);
  return Date.UTC(p.year, p.month - 1, p.day) / 86_400_000;
};

/** "Today", "Tomorrow", "In 5 days" (lime pill on the Next booking card). */
export function whenLabel(startsAt: string, now: number): string {
  const days = dayNumber(startsAt) - dayNumber(now);
  if (days <= 0) return new Date(startsAt).getTime() <= now ? 'Now' : 'Today';
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

/** The listing's first photo, else the provider's cover, else its logo. */
export function rowPhoto(b: BookingRow): string | null {
  const media = [...(b.listing.media ?? [])].sort((x, y) => x.sort_order - y.sort_order)[0];
  return media?.url ?? b.business.cover_url ?? b.business.logo_url ?? null;
}
