import { z } from 'zod';
import { LIMITS } from '../constants';
import { normalizePkPhone } from '../format/phone';
import { PK_CITIES } from '../listing-wizard';
import { localDateSchema, optionalText, requiredText, uuidSchema } from './common';

// Figma: "Search Filter", "Search Filter Long", "Add loc" (Explore filters),
// "Recommend a place" (v2), "Bucket List".

export const SEARCH_SORTS = ['recommended', 'popular', 'rating', 'price_low', 'price_high', 'distance'] as const;
export type SearchSort = (typeof SEARCH_SORTS)[number];

/**
 * Search and Explore filters. Prices are minor units; distance is kilometres.
 * Every field is optional so the schema also parses URL query params on web.
 */
export const searchFiltersSchema = z
  .object({
    query: optionalText(LIMITS.searchQuery, 'Search'),
    /** Explore tabs: Experiences / Businesses (`service` listings). */
    type: z.enum(['experience', 'service']).optional(),
    categoryId: uuidSchema.optional(),
    /** Several categories at once (a Filters chip such as "Beauty" covers hair, nails, ...). */
    categoryIds: z.array(uuidSchema).max(20).optional(),
    /** Filters > "Host": only listings with a local host. */
    hostedOnly: z.boolean().optional(),
    /** v2 Filters category chips: category slugs, each also covering its child categories ("beauty" covers hair, nails, ...). */
    categorySlugs: z.array(z.string().min(1).max(60)).max(20).optional(),
    /** v2: only listings from these provider types ("Solo pros only" is `['solo_pro']`). */
    providerTypes: z.array(z.enum(['shop', 'solo_pro', 'tour_company'])).max(3).optional(),
    /** v2: only listings from these providers (open now, within a distance; resolved by the caller). */
    businessIds: z.array(uuidSchema).max(200).optional(),
    city: optionalText(80, 'City'),
    /** A neighbourhood within the city (business location `area`, e.g. "F-7 Markaz"). */
    area: optionalText(80, 'Area'),
    near: z
      .object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) })
      .optional(),
    date: localDateSchema.optional(),
    language: optionalText(40, 'Language'),
    /** v2 Language sheet: listings in any of these languages (ISO codes). */
    languages: z.array(z.string().min(2).max(8)).max(10).optional(),
    /** "Top Host" / "Host" filter. */
    hostId: uuidSchema.optional(),
    maxDistanceKm: z.coerce.number().positive().max(500).optional(),
    priceMin: z.coerce.number().int().min(0).optional(),
    priceMax: z.coerce.number().int().min(0).optional(),
    /** Minimum average rating; v2 chips use halves (3.5+, 4.0+, 4.5+). */
    minRating: z.coerce.number().min(1).max(5).multipleOf(0.5).optional(),
    sort: z.enum(SEARCH_SORTS).default('recommended'),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    offset: z.coerce.number().int().min(0).default(0),
  })
  .refine((f) => f.priceMin === undefined || f.priceMax === undefined || f.priceMin <= f.priceMax, {
    message: 'Minimum price must be below maximum price',
    path: ['priceMax'],
  })
  .refine((f) => f.sort !== 'distance' || f.near !== undefined, {
    message: 'Turn on location to sort by distance',
    path: ['sort'],
  });

export type SearchFiltersInput = z.input<typeof searchFiltersSchema>;
export type SearchFilters = z.output<typeof searchFiltersSchema>;

/** Instagram handle: letters, numbers, dots and underscores, up to 30 (Instagram's own rule). */
const INSTAGRAM_HANDLE = /^@?([A-Za-z0-9._]{1,30})$/;
/** instagram.com/<handle> links pasted into the field. */
const INSTAGRAM_URL = /^(?:https?:\/\/)?(?:www\.)?instagram\.com\/([A-Za-z0-9._]{1,30})\/?(?:\?.*)?$/i;

/** Recommend a place "Where": the first known Pakistani city named in the text, if any. */
export function cityFromArea(area: string): string | undefined {
  const parts = area.split(',').map((p) => p.trim().toLowerCase()).reverse();
  for (const part of parts) {
    const city = PK_CITIES.find((c) => c.name.toLowerCase() === part);
    if (city) return city.name;
  }
  return undefined;
}

/**
 * Recommend a place v2 (2010:2452 Type, 2010:2502 Details). One "Phone or
 * Instagram" field: a Pakistani number goes to `contactPhone`, anything that
 * looks like a handle (or an instagram.com link) to `contactHandle`. "Other"
 * in the category sheet ('other') leaves `categoryId` empty.
 */
export const recommendPlaceSchema = z
  .object({
    type: z.enum(['shop', 'solo_pro'], { message: 'Pick a business or a solo pro' }),
    name: requiredText('Name', LIMITS.recommendationName),
    /** A category id, or 'other'. */
    categoryId: z.union([uuidSchema, z.literal('other')], { message: 'Pick a category' }),
    area: requiredText('Where', { max: 200 }),
    contact: z.string().trim().max(80).optional(),
    note: optionalText(LIMITS.recommendationNote, 'Why you love it'),
  })
  .transform(({ contact, categoryId, ...form }, ctx) => {
    let contactPhone: string | undefined;
    let contactHandle: string | undefined;
    if (contact) {
      const looksLikePhone = /^[+\d][\d\s-]*$/.test(contact);
      const handle = contact.match(INSTAGRAM_URL)?.[1] ?? (looksLikePhone ? undefined : contact.match(INSTAGRAM_HANDLE)?.[1]);
      if (looksLikePhone) {
        contactPhone = normalizePkPhone(contact, { allowLandline: true }) ?? undefined;
        if (!contactPhone) ctx.addIssue({ code: 'custom', path: ['contact'], message: 'Enter a valid Pakistani phone number' });
      } else if (handle && handle.length >= 2) {
        contactHandle = `@${handle}`;
      } else {
        ctx.addIssue({ code: 'custom', path: ['contact'], message: 'Enter a phone number or an Instagram handle' });
      }
    }
    return {
      ...form,
      categoryId: categoryId === 'other' ? undefined : categoryId,
      city: cityFromArea(form.area),
      contactPhone,
      contactHandle,
    };
  });

export type RecommendPlaceInput = z.input<typeof recommendPlaceSchema>;
export type RecommendPlace = z.output<typeof recommendPlaceSchema>;

/** "New list" / "Rename list" (App Design 2 2000:3690, 2000:4320). */
export const bucketListNameSchema = z.object({
  name: requiredText('Name', { max: LIMITS.bucketListName }),
});
export type BucketListNameForm = z.output<typeof bucketListNameSchema>;

/** Who can see a list: "Only me" or "Shared" (New list 2000:3690). */
export const bucketListVisibilitySchema = z.enum(['private', 'shared']);
export type BucketListVisibility = z.output<typeof bucketListVisibilitySchema>;

/** Saving to a bucket list: exactly one of a listing or a business. */
export const bucketListItemSchema = z
  .object({
    bucketListId: uuidSchema,
    listingId: uuidSchema.optional(),
    businessId: uuidSchema.optional(),
    note: optionalText(LIMITS.bucketListNote, 'Note'),
  })
  .refine((v) => (v.listingId ? 1 : 0) + (v.businessId ? 1 : 0) === 1, {
    message: 'Save either an experience or a business',
    path: ['listingId'],
  });

export type BucketListItemForm = z.output<typeof bucketListItemSchema>;
