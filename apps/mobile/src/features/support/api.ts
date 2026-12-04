import type { FeedbackTopic } from '@moment/shared';
import { api } from '@/lib/api';

// Thin helpers over `api.support` (packages/shared/src/api/social.ts). The
// support API has no "about" or rating field, so Give us feedback folds them
// into the message ("[About: Groups] [Rating: 4/5] ...").

/** Give us feedback (2016:2670) "What's it about?": the chip and the ticket topic it files under. */
export const FEEDBACK_CHOICES = [
  { value: 'booking', label: 'Booking', topic: 'booking' },
  { value: 'groups', label: 'Groups', topic: 'app' },
  { value: 'payments', label: 'Payments', topic: 'payment' },
  { value: 'bug', label: 'App bug', topic: 'app' },
  { value: 'idea', label: 'Idea', topic: 'suggestion' },
  { value: 'other', label: 'Other', topic: 'other' },
] as const satisfies readonly { value: string; label: string; topic: FeedbackTopic }[];
export type FeedbackChoice = (typeof FEEDBACK_CHOICES)[number]['value'];

/** Sends feedback as a support ticket. The screenshot is not uploaded yet (see `features/support/mock.ts`). */
export function sendFeedback({ choice, rating, message }: { choice: FeedbackChoice; rating: number | null; message: string }) {
  const picked = FEEDBACK_CHOICES.find((c) => c.value === choice) ?? FEEDBACK_CHOICES[5];
  const prefix = `[About: ${picked.label}]${rating ? ` [Rating: ${rating}/5]` : ''}`;
  return api.support.submitFeedback({ topic: picked.topic, message: `${prefix} ${message.trim()}` });
}

/** Contact support with no open ticket: the first message opens one. */
export function openSupportTicket(message: string) {
  return api.support.openTicket('Help from the app', message.trim());
}

/** Tickets the user can still write in. */
export const OPEN_STATUSES = ['open', 'pending'] as const;
