import { router } from 'expo-router';

/** Open a business page (optionally on its Services tab). */
export const openBusiness = (slug: string, tab?: 'services') =>
  router.push({ pathname: '/business/[slug]', params: tab ? { slug, tab } : { slug } });

/**
 * Top Hosts and host rows: v2 removed the Host Profile (hosts become solo
 * pros, whose profile comes with the Solo pro phase), so a host opens the
 * business they work for.
 */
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
