import { router } from 'expo-router';

/**
 * Open a provider's page (optionally on its Services tab). The page shows
 * Business details for shops and tour companies and the Solo pro profile for
 * solo pros (by `provider_type`), so callers need not know which.
 */
export const openBusiness = (slug: string, tab?: 'services') =>
  router.push({ pathname: '/business/[slug]', params: tab ? { slug, tab } : { slug } });

/** Old host rows: a host (staff member) opens the page of the business they work for. */
export function openHost(host: { business: { slug: string } }) {
  openBusiness(host.business.slug);
}

/**
 * Any listing card opens its business: services on the Services tab. v2
 * removed Experience details; an experience opens its business page.
 */
export function openListing(listing: { type?: string | null; business: { slug: string } }) {
  openBusiness(listing.business.slug, listing.type === 'service' ? 'services' : undefined);
}
