import { z } from 'zod';
import { LIMITS, REVIEW_TAG_KEYS } from '../constants';
import { localDateSchema, mediaRefSchema, optionalText, ratingSchema, requiredText, uuidSchema } from './common';

// Figma: "Write a review", "Create new group", "Group Rename", "Group Settings",
// "Chat", "Give us feedback", "Adventure Quiz".

/** "Write a review": "How was your experience?", comment and media optional. */
export const reviewSchema = z.object({
  bookingId: uuidSchema,
  rating: ratingSchema,
  body: optionalText(LIMITS.reviewBody, 'Comment'),
  photos: z.array(mediaRefSchema).max(LIMITS.reviewPhotos, { message: `Add up to ${LIMITS.reviewPhotos} photos` }).default([]),
  /** Quick tags (Write a review 1991:3876). */
  tags: z.array(z.enum(REVIEW_TAG_KEYS)).max(REVIEW_TAG_KEYS.length).default([]),
});

export type ReviewInput = z.input<typeof reviewSchema>;
export type ReviewForm = z.output<typeof reviewSchema>;

/** Business portal: replying to a review. */
export const reviewReplySchema = z.object({
  reviewId: uuidSchema,
  reply: requiredText('Reply', { max: LIMITS.reviewReply }),
});

const groupName = requiredText('Group name', LIMITS.groupName);

/** "Create new group": name and topic in the design; trip details are optional extras for Group Match. */
/** What a group is for (Create group 1: Trip crew, Family, Friends, Wedding, Fitness, Study). */
export const GROUP_TYPES = ['trip_crew', 'family', 'friends', 'wedding', 'fitness', 'study'] as const;
export type GroupType = (typeof GROUP_TYPES)[number];

export const createGroupSchema = z
  .object({
    name: groupName,
    /** "Group Topic (Optional)". */
    description: optionalText(LIMITS.groupDescription, 'Group topic'),
    destinationCity: optionalText(80, 'Destination'),
    startDate: localDateSchema.optional(),
    endDate: localDateSchema.optional(),
    visibility: z.enum(['private', 'public']).default('private'),
    isOpenToMatch: z.boolean().default(false),
    maxMembers: z.number().int().min(LIMITS.groupMembers.min).max(LIMITS.groupMembers.max).default(12),
    interestTagIds: z.array(uuidSchema).max(10).default([]),
    /** "Upload Cover Photo": a storage ref from `groups.uploadCover`. */
    coverUrl: mediaRefSchema.optional(),
    /** Create group 1 "What's it for?" (1976:4272). */
    type: z.enum(GROUP_TYPES).optional(),
    /** Create group 3 safety for public groups (1976:4447). */
    requiresApproval: z.boolean().default(true),
    verifiedOnly: z.boolean().default(false),
    womenOnly: z.boolean().default(false),
    hidePhone: z.boolean().default(true),
  })
  .refine((g) => !g.startDate || !g.endDate || g.endDate >= g.startDate, {
    message: 'End date must be on or after the start date',
    path: ['endDate'],
  });

export type CreateGroupInput = z.input<typeof createGroupSchema>;
export type CreateGroupForm = z.output<typeof createGroupSchema>;

/** What a plan is (Create plan 1977:4167 "What are you planning?"). */
export const PLAN_KINDS = ['trip', 'dinner', 'event', 'outing'] as const;
export type PlanKind = (typeof PLAN_KINDS)[number];

/**
 * Create plan (1977:4167): kind, name, dates, where, who's coming, and the
 * starter checklist. Options come from a shared list or a decided suggestion.
 */
export const createPlanSchema = z
  .object({
    groupId: uuidSchema,
    kind: z.enum(PLAN_KINDS),
    title: requiredText('Plan name', { min: 2, max: 80 }),
    place: optionalText(120, 'Where'),
    startDate: localDateSchema.optional(),
    endDate: localDateSchema.optional(),
    /** Members going besides you; you always go. */
    people: z.array(uuidSchema).max(100).default([]),
    withChecklist: z.boolean().default(false),
    /** "Split costs equally": off starts the split on custom amounts. */
    splitEqually: z.boolean().default(true),
    listingIds: z.array(uuidSchema).max(20).default([]),
    suggestionId: uuidSchema.optional(),
  })
  .refine((p) => !p.startDate || !p.endDate || p.endDate >= p.startDate, {
    message: 'The end date is before the start date',
    path: ['endDate'],
  });

export type CreatePlanInput = z.input<typeof createPlanSchema>;
export type CreatePlanForm = z.output<typeof createPlanSchema>;

/** A checklist task (Checklist 1974:4044 "+ Add task"). */
export const planTaskSchema = z.object({
  title: requiredText('Task', { max: 120 }),
  assigneeId: uuidSchema.nullable().default(null),
  dueOn: localDateSchema.nullable().default(null),
});

export type PlanTaskInput = z.input<typeof planTaskSchema>;

/** "Group Rename". */
export const renameGroupSchema = z.object({ name: groupName });

/** "Group Settings": "Make Private" / "Enable Sharing" (public = anyone with the link can join). */
export const groupSettingsSchema = z.object({
  visibility: z.enum(['private', 'public']).optional(),
  isOpenToMatch: z.boolean().optional(),
  sharingEnabled: z.boolean().optional(),
  likesVisibility: z.enum(['everyone', 'only_me']).optional(),
});
export type GroupSettings = z.output<typeof groupSettingsSchema>;

/** Chat composer. Attachments are uploaded to `chat-attachments` first and referenced by path. */
export const sendMessageSchema = z
  .object({
    conversationId: uuidSchema,
    body: optionalText(LIMITS.messageBody, 'Message'),
    attachments: z
      .array(z.object({ path: z.string().min(1), name: z.string().optional(), mimeType: z.string().optional() }))
      .max(10)
      .default([]),
  })
  .refine((m) => Boolean(m.body) || m.attachments.length > 0, { message: 'Type a message', path: ['body'] });

export type SendMessageForm = z.output<typeof sendMessageSchema>;

export const FEEDBACK_TOPICS = ['app', 'booking', 'payment', 'business', 'suggestion', 'other'] as const;
export type FeedbackTopic = (typeof FEEDBACK_TOPICS)[number];

export const FEEDBACK_TOPIC_LABELS: Record<FeedbackTopic, string> = {
  app: 'The Moment app',
  booking: 'A booking',
  payment: 'Payments and refunds',
  business: 'A business or host',
  suggestion: 'A suggestion',
  other: 'Something else',
};

/** "Give us feedback" (and Support): stored as a support ticket. */
export const feedbackSchema = z.object({
  topic: z.enum(FEEDBACK_TOPICS, { message: 'Pick a topic' }),
  message: requiredText('Feedback', { min: 10, max: LIMITS.supportBody }),
  bookingId: uuidSchema.optional(),
  businessId: uuidSchema.optional(),
});

export type FeedbackForm = z.output<typeof feedbackSchema>;

/** Replying inside an existing support ticket. */
export const supportMessageSchema = z.object({
  ticketId: uuidSchema,
  body: requiredText('Message', { max: LIMITS.supportBody }),
});

/** "Adventure Quiz": one answer per question, scored by `submit_quiz`. */
export const quizSubmissionSchema = z.object({
  answerIds: z
    .array(uuidSchema)
    .min(1, { message: 'Answer at least one question' })
    .refine((ids) => new Set(ids).size === ids.length, { message: 'Duplicate answers' }),
});
