import type { BucketListVisibility } from '@moment/shared';
import { router } from 'expo-router';
import { openBusiness, openListing } from '@/features/business/navigation';
import { firstMedia, priceText, ratingText, shortName, tripPrice } from '@/features/discovery/labels';
import { api } from '@/lib/api';
import type { BucketListDetail, SaveTarget } from './queries';

// Display rules for the v2 Bucket List (Lists 1999:3162, List detail 1999:3281).

export type ItemKind = 'trip' | 'shop' | 'solo';

/** List detail type pills: All, Trips, Shops, Solo pros (1999:3281). */
export const KIND_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'trip', label: 'Trips' },
  { value: 'shop', label: 'Shops' },
  { value: 'solo', label: 'Solo pros' },
] as const satisfies readonly { value: ItemKind | 'all'; label: string }[];
export type KindFilter = (typeof KIND_FILTERS)[number]['value'];

/** "Shared" or "Private" under a list card; "Only me" / "Shared" in the New list sheet. */
export const visibilityLabel = (v: BucketListVisibility) => (v === 'shared' ? 'Shared' : 'Private');
export const VISIBILITY_OPTIONS = [
  { value: 'private', label: 'Only me' },
  { value: 'shared', label: 'Shared' },
] as const satisfies readonly { value: BucketListVisibility; label: string }[];

/** "6 places", "1 place". */
export const placesText = (count: number) => `${count} place${count === 1 ? '' : 's'}`;

/** "6 places · Shared" (list cards, the options sheet). */
export const listMeta = (count: number, visibility: BucketListVisibility) => `${placesText(count)} · ${visibilityLabel(visibility)}`;

/** Lists subtitle: "3 lists · 14 saved". */
export const listsSummary = (lists: number, saved: number) => `${lists} list${lists === 1 ? '' : 's'} · ${saved} saved`;

type Item = BucketListDetail['items'][number];

export interface ItemView {
  id: string;
  target: SaveTarget;
  kind: ItemKind;
  title: string;
  /** "Group trip · Northern Trails", "Shop · F-6, Islamabad", "Solo pro · Hamza R.". */
  subtitle: string;
  image: string | null;
  price: string | null;
  rating: string | null;
  open: () => void;
}

const where = (area: string | null | undefined, city: string | null | undefined) => [area, city].filter(Boolean).join(', ');

/** One saved item as a List detail row: a listing (service or trip) or a whole provider. */
export function itemView(item: Pick<Item, 'id' | 'listing' | 'business'>): ItemView | null {
  const { listing, business } = item;
  if (listing) {
    const type = listing.business.provider_type;
    const kind: ItemKind = type === 'tour_company' || listing.type === 'experience' ? 'trip' : type === 'solo_pro' ? 'solo' : 'shop';
    const subtitle =
      kind === 'trip'
        ? `Group trip · ${listing.business.name}`
        : kind === 'solo'
          ? `Solo pro · ${shortName(listing.business.name, 'solo_pro')}`
          : `Shop · ${where(listing.location?.area, listing.city) || listing.business.name}`;
    return {
      id: item.id,
      target: { kind: 'listing', id: listing.id },
      kind,
      title: listing.title,
      subtitle,
      image: api.media.url(firstMedia(listing.media) ?? listing.business.logo_url),
      price: kind === 'trip' ? tripPrice(listing.price_amount, listing.currency, listing.price_unit) : priceText(listing.price_amount, listing.currency),
      rating: ratingText(listing.rating_avg),
      open: () => (kind === 'trip' ? router.push({ pathname: '/trip/[id]', params: { id: listing.id } }) : openListing(listing)),
    };
  }
  if (business) {
    const type = business.provider_type;
    const kind: ItemKind = type === 'tour_company' ? 'trip' : type === 'solo_pro' ? 'solo' : 'shop';
    const place = business.locations.find((l) => l.is_primary) ?? business.locations[0];
    const label = kind === 'trip' ? 'Company' : kind === 'solo' ? 'Solo pro' : 'Shop';
    return {
      id: item.id,
      target: { kind: 'business', id: business.id },
      kind,
      title: business.name,
      subtitle: [label, where(place?.area, place?.city)].filter(Boolean).join(' · '),
      image: api.media.url(business.cover_url ?? business.logo_url),
      price: null,
      rating: ratingText(business.rating_avg),
      open: () => openBusiness(business.slug),
    };
  }
  return null;
}

export const shareLink = (token: string) => `moment://bucket-list/${token}`;

/** Card and cover line: "6 places · Shared with Uni Friends", "3 places · Fatima's list", else "6 places · Private". */
export function listLine(l: { visibility: BucketListVisibility; group?: { name: string } | null; role?: string; ownerName?: string | null }, count: number) {
  if (l.role && l.role !== 'owner' && l.ownerName) return `${placesText(count)} · ${l.ownerName.split(' ')[0]}’s list`;
  if (l.group) return `${placesText(count)} · Shared with ${l.group.name}`;
  return listMeta(count, l.visibility);
}
