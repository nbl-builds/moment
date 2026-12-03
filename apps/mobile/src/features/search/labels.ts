import { formatPrice } from '@moment/shared';
import { router } from 'expo-router';
import { openListing } from '@/features/business/navigation';
import { firstMedia, priceText, ratingText, tripPrice, type ProviderType } from '@/features/discovery/labels';
import { UNDER_PRICE } from './filters';
import type { SearchResult } from './search';

// Display rules for Search results and suggestions (2003:2972, 2003:3066).

const TYPE_LABEL: Record<ProviderType, string> = { shop: 'Shop', solo_pro: 'Solo pro', tour_company: 'Group trip' };
export const typeLabel = (t: ProviderType) => TYPE_LABEL[t];

/** "Under Rs 5k" (Results quick chip 2003:3062). */
export const underPriceLabel = `Under ${formatPrice(UNDER_PRICE, { compact: true }).replace(/K$/, 'k')}`;

/** Result card (2003:3066): photo, rating, distance, title, "Business · Shop", price with "from". */
export function resultCard(r: SearchResult, distanceKm: number | undefined) {
  const type = r.business.provider_type;
  return {
    image: firstMedia(r.media) ?? r.business.logo_url,
    title: r.title,
    subtitle: `${r.business.name} · ${typeLabel(type)}`,
    rating: ratingText(r.rating_avg),
    distance: distanceKm !== undefined ? `${distanceKm.toFixed(1)} km` : null,
    price: type === 'tour_company' ? tripPrice(r.price_amount, r.currency, r.price_unit) : priceText(r.price_amount, r.currency),
  };
}

/**
 * Suggestion row (2003:2984 / 2991): a shop or trip shows the listing and
 * "Business · area"; a solo pro shows the person (round photo) and "what · area".
 */
export function suggestionRow(r: SearchResult) {
  const type = r.business.provider_type;
  const where = r.location?.area ?? r.city;
  const solo = type === 'solo_pro';
  return {
    image: solo ? (r.business.logo_url ?? firstMedia(r.media)) : (firstMedia(r.media) ?? r.business.logo_url),
    round: solo,
    title: solo ? r.business.name : r.title,
    subtitle: [solo ? (r.category?.name ?? r.title) : r.business.name, where].filter(Boolean).join(' · '),
    pill: typeLabel(type),
  };
}

/** Open a result: trips open the trip page (placeholder until Phase 9); services the business's Services tab. */
export function openResult(r: SearchResult) {
  if (r.business.provider_type === 'tour_company') {
    router.push({ pathname: '/trip/[id]', params: { id: r.id } });
    return;
  }
  openListing(r);
}
