import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

/** Category sheet (2010:2571) chips in Figma order, mapped to `categories` slugs. "Other" has no category. */
export const RECOMMEND_CATEGORIES = [
  { slug: 'beauty', label: 'Beauty' },
  { slug: 'health-wellness', label: 'Health & Wellness' },
  { slug: 'fitness', label: 'Fitness' },
  { slug: 'tutoring', label: 'Tutoring' },
  { slug: 'food', label: 'Food' },
  { slug: 'tours', label: 'Trips' },
  { slug: 'art-culture', label: 'Art & Culture' },
  { slug: 'entertainment', label: 'Entertainment' },
  { slug: 'repairs', label: 'Repairs' },
  { slug: 'other', label: 'Other' },
] as const;

export type RecommendCategorySlug = (typeof RECOMMEND_CATEGORIES)[number]['slug'];

/** slug -> category id. A slug missing from the database is sent as "Other". */
export function useRecommendCategoryIds() {
  return useQuery({
    queryKey: ['categories', 'recommend'],
    staleTime: 60 * 60 * 1000,
    queryFn: async () => {
      const rows = await api.catalog.categoriesBySlug(RECOMMEND_CATEGORIES.map((c) => c.slug).filter((s) => s !== 'other'));
      return Object.fromEntries(rows.map((r) => [r.slug, r.id])) as Partial<Record<RecommendCategorySlug, string>>;
    },
  });
}

export const recommendCategoryLabel = (slug: string | undefined) => RECOMMEND_CATEGORIES.find((c) => c.slug === slug)?.label;
