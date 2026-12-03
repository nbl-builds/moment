import type { ILLUSTRATIONS } from './illustrations';

export interface OnboardingSlideData {
  key: keyof typeof ILLUSTRATIONS;
  title: string;
  body: string;
  cta: string;
}

/** Onboarding 1 to 4 (App Design 2 2005:3040, 2005:3138, 2005:3200, 2005:3285). */
export const onboardingSlides: readonly OnboardingSlideData[] = [
  {
    key: 'book',
    title: 'Book trusted local services',
    body: 'Salons, tutors, trainers and more, near you. Pick a time and you’re booked.',
    cta: 'Next',
  },
  { key: 'compare', title: 'Shops and solo pros, side by side', body: 'Compare reviews and prices, then book the one that fits you.', cta: 'Next' },
  { key: 'plan', title: 'Plan it together', body: 'Make a group, vote on ideas, split the cost and book as one.', cta: 'Next' },
  {
    key: 'trips',
    title: 'Join a Group Trip',
    body: 'Travel with verified tour companies and local guides. Meet people who like what you like.',
    cta: 'Get started',
  },
];
