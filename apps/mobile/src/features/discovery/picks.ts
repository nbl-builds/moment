import { router } from 'expo-router';
import { openBusiness } from '@/features/business/navigation';
import type { PickData } from '@/features/home/use-home-data';
import { priceText, providerPill, ratingText, shortName, tripPrice } from './labels';

/** Just for you row (1988:4028): the listing, who runs it and where, rating, price and the provider pill. */
export function pickRow(p: PickData) {
  return {
    title: p.title,
    subtitle: [shortName(p.business_name, p.provider_type), p.area].filter(Boolean).join(' · '),
    rating: ratingText(p.rating_avg),
    price: p.provider_type === 'tour_company' ? tripPrice(p.price_amount, p.currency, p.price_unit) : priceText(p.price_amount, p.currency),
    pill: providerPill(p.provider_type, 'row'),
  };
}

/** Open a pick: services land on the business's Services tab; trips open the trip placeholder until Phase 9. */
export function openPick(p: PickData) {
  if (p.provider_type === 'tour_company') {
    router.push({ pathname: '/trip/[id]', params: { id: p.id } });
    return;
  }
  openBusiness(p.business_slug, p.type === 'service' ? 'services' : undefined);
}
