import type { IconName } from '@/components/ui/icons';

/**
 * Home category row (1988:3882). Beauty, Tutoring, Fitness and Repairs open
 * Popular near you for those categories (slugs match a category or its group);
 * Trips opens Group Trips; More opens Search.
 */
export interface HomeCategory {
  key: string;
  label: string;
  icon: IconName;
  /** Category or category group slugs (`discover_providers` p_category_slugs). */
  slugs?: string[];
  /** See all subtitle when opened from the category row. */
  subtitle?: string;
  /** Lime tile (Trips in 1988:3900). */
  highlight?: boolean;
}

export const HOME_CATEGORIES: HomeCategory[] = [
  { key: 'beauty', label: 'Beauty', icon: 'v2-cat-beauty', slugs: ['beauty'], subtitle: 'Salons, makeup artists and nail studios' },
  { key: 'tutoring', label: 'Tutoring', icon: 'v2-cat-tutoring', slugs: ['tutoring'], subtitle: 'Tutors for school, O and A levels' },
  { key: 'fitness', label: 'Fitness', icon: 'v2-cat-fitness', slugs: ['fitness'], subtitle: 'Yoga, pilates and personal trainers' },
  { key: 'repairs', label: 'Repairs', icon: 'v2-cat-repairs', slugs: ['repairs'], subtitle: 'Electricians, plumbers and handymen' },
  { key: 'trips', label: 'Trips', icon: 'v2-cat-trips', highlight: true },
  { key: 'more', label: 'More', icon: 'v2-cat-more' },
];

export const homeCategory = (key: string | undefined) => HOME_CATEGORIES.find((c) => c.key === key && c.slugs);
