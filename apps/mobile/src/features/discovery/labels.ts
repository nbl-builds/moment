import { formatPrice, type Enums } from '@moment/shared';
import type { PillVariant } from '@/components/v2';

// Display rules shared by the v2 Home rails and See all lists
// (App Design 2 1988:3862, 1989:3576 / 3724 / 3862 / 3974).

export type ProviderType = Enums<'provider_type'>;

const PILL_LABEL: Record<ProviderType, string> = { shop: 'Shop', solo_pro: 'Solo pro', tour_company: 'Company' };

/**
 * The provider pill. On photos: Shop and Company white, Solo pro lime
 * (1988:3937 / 3948). On white rows: Shop and Company grey, Solo pro soft lime (1988:4050 / 4034).
 */
export function providerPill(type: ProviderType, on: 'photo' | 'row'): { label: string; variant: PillVariant } {
  if (type === 'solo_pro') return { label: PILL_LABEL.solo_pro, variant: on === 'photo' ? 'lime' : 'limeSoft' };
  return { label: PILL_LABEL[type], variant: on === 'photo' ? 'card' : 'bg' };
}

/** Group Trips pill for who runs the trip: "Company", or "Local guide" for a solo pro (1989:3955). */
export function tripRunnerLabel(type: ProviderType): string {
  return type === 'solo_pro' ? 'Local guide' : PILL_LABEL.tour_company;
}

/** "Usman Tariq" -> "Usman T." (Top pros tiles, Just for you rows). Businesses keep their name. */
export function shortName(name: string, type: ProviderType): string {
  if (type !== 'solo_pro') return name;
  const [first, ...rest] = name.trim().split(/\s+/);
  const last = rest.at(-1);
  return first && last ? `${first} ${last.charAt(0)}.` : name;
}

/**
 * "Salon · F-7 Markaz" for a shop; a solo pro: "Makeup artist · Home visits"
 * when they come to you (1989:3576), else "Yoga coach · F-6".
 */
export function providerSubtitle(p: {
  provider_type: ProviderType;
  tagline: string | null;
  category_name: string | null;
  area: string | null;
  comes_to_you?: boolean | null;
}): string {
  if (p.provider_type === 'solo_pro') return [p.tagline ?? p.category_name, p.comes_to_you ? 'Home visits' : p.area].filter(Boolean).join(' · ');
  return [p.category_name ?? p.tagline, p.area].filter(Boolean).join(' · ');
}

/** "Rs 1,500" (rows) or "From Rs 2,500" (Popular cards, `from`). */
export function priceText(amount: number | null, currency: string | null, from = false): string | null {
  if (amount === null) return null;
  const price = formatPrice(amount, { currency: currency ?? undefined });
  return from ? `From ${price}` : price;
}

/** "5 days", "1 day", "4 hours", "45 min". */
export function durationText(minutes: number | null): string | null {
  if (!minutes) return null;
  if (minutes >= 1440) {
    const days = Math.round(minutes / 1440);
    return `${days} day${days === 1 ? '' : 's'}`;
  }
  if (minutes >= 60) {
    const hours = Math.round(minutes / 60);
    return `${hours} hour${hours === 1 ? '' : 's'}`;
  }
  return `${minutes} min`;
}

/** "8 seats left" / "1 seat left". */
export function seatsText(seats: number): string {
  return `${seats} seat${seats === 1 ? '' : 's'} left`;
}

/** One decimal, as the cards show ratings ("4.8"). */
export function ratingText(rating: number | string | null): string | null {
  const value = Number(rating);
  return Number.isFinite(value) && value > 0 ? value.toFixed(1) : null;
}

/** Multi-day trips carry their length in the See all title: "Hunza & Khunjerab, 5 days" (1989:3947). */
export function tripTitle(title: string, minutes: number | null): string {
  return minutes && minutes >= 1440 ? `${title}, ${durationText(minutes)}` : title;
}

/** Trip price: "Rs 45,000 pp" per person (1988:3775), else the plain price. */
export function tripPrice(amount: number | null, currency: string | null, unit: Enums<'price_unit'> | null): string | null {
  const price = priceText(amount, currency);
  return price && unit === 'per_person' ? `${price} pp` : price;
}

/** Display photo for a booking or listing: the first media by sort order, else a fallback. */
export function firstMedia(media: { url: string; sort_order: number | null }[] | null | undefined): string | null {
  return [...(media ?? [])].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))[0]?.url ?? null;
}
