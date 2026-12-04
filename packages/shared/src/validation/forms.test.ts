import { describe, expect, it } from 'vitest';
import { bucketListItemSchema, bucketListNameSchema, recommendPlaceSchema, searchFiltersSchema } from './discovery';
import { personalInfoSchema, splitDisplayName, toDisplayName } from './profile';
import {
  createGroupSchema,
  createPlanSchema,
  feedbackSchema,
  planTaskSchema,
  quizSubmissionSchema,
  renameGroupSchema,
  reviewSchema,
  sendMessageSchema,
} from './social';

const ID = '7b0c4a39-5d8e-4f7a-9b3c-2a1d0e6f8c45';
const ID2 = 'c2d9e8f1-3a4b-4c5d-8e6f-7a8b9c0d1e2f';

describe('search filters', () => {
  it('applies defaults', () => {
    expect(searchFiltersSchema.parse({})).toEqual({ sort: 'recommended', limit: 20, offset: 0 });
  });

  it('coerces URL query params', () => {
    const parsed = searchFiltersSchema.parse({ priceMin: '100000', priceMax: '500000', minRating: '4', limit: '10' });
    expect(parsed).toMatchObject({ priceMin: 100000, priceMax: 500000, minRating: 4, limit: 10 });
  });

  it('validates ranges', () => {
    expect(searchFiltersSchema.safeParse({ priceMin: 5000, priceMax: 1000 }).error?.issues[0]?.path).toEqual(['priceMax']);
    expect(searchFiltersSchema.safeParse({ minRating: 6 }).success).toBe(false);
    expect(searchFiltersSchema.safeParse({ sort: 'distance' }).error?.issues[0]?.message).toBe(
      'Turn on location to sort by distance',
    );
    expect(searchFiltersSchema.safeParse({ sort: 'distance', near: { lat: 33.7, lng: 73.0 } }).success).toBe(true);
  });

  it('takes the v2 filters', () => {
    const parsed = searchFiltersSchema.parse({
      categorySlugs: ['beauty', 'tutoring'],
      providerTypes: ['solo_pro'],
      languages: ['en', 'ur'],
      minRating: '4.5',
    });
    expect(parsed).toMatchObject({ categorySlugs: ['beauty', 'tutoring'], providerTypes: ['solo_pro'], languages: ['en', 'ur'], minRating: 4.5 });
    expect(searchFiltersSchema.safeParse({ minRating: 4.2 }).success).toBe(false);
    expect(searchFiltersSchema.safeParse({ providerTypes: ['host'] }).success).toBe(false);
  });
});

describe('recommend a place', () => {
  const base = { type: 'shop', name: '  Little Chefs cooking class ', categoryId: 'other', area: 'F-6 Markaz, Islamabad' } as const;

  it('parses the v2 form and finds the city in Where', () => {
    expect(recommendPlaceSchema.parse({ ...base, contact: '', note: '' })).toEqual({
      type: 'shop',
      name: 'Little Chefs cooking class',
      categoryId: undefined,
      area: 'F-6 Markaz, Islamabad',
      city: 'Islamabad',
      contactPhone: undefined,
      contactHandle: undefined,
      note: undefined,
    });
  });

  it('sends a phone number to contactPhone and a handle to contactHandle', () => {
    expect(recommendPlaceSchema.parse({ ...base, contact: '0300 1234567' }).contactPhone).toBe('+923001234567');
    expect(recommendPlaceSchema.parse({ ...base, contact: '@littlechefs.isb' }).contactHandle).toBe('@littlechefs.isb');
    expect(recommendPlaceSchema.parse({ ...base, contact: 'https://instagram.com/littlechefs.isb/' }).contactHandle).toBe('@littlechefs.isb');
    expect(recommendPlaceSchema.safeParse({ ...base, contact: '12345' }).success).toBe(false);
    expect(recommendPlaceSchema.safeParse({ ...base, contact: 'not a handle!' }).success).toBe(false);
  });

  it('leaves city empty when Where names no known city', () => {
    expect(recommendPlaceSchema.parse({ ...base, area: 'Near Daman-e-Koh' }).city).toBeUndefined();
  });

  it('requires type, name, category and where', () => {
    const result = recommendPlaceSchema.safeParse({ name: 'X', area: '' });
    const messages = result.error?.issues.map((i) => i.message);
    expect(messages).toContain('Pick a business or a solo pro');
    expect(messages).toContain('Name must be at least 2 characters');
    expect(messages).toContain('Pick a category');
    expect(messages).toContain('Where is required');
  });
});

describe('bucket list', () => {
  it('needs exactly one target', () => {
    expect(bucketListItemSchema.safeParse({ bucketListId: ID2, listingId: ID }).success).toBe(true);
    expect(bucketListItemSchema.safeParse({ bucketListId: ID2, businessId: ID }).success).toBe(true);
    expect(bucketListItemSchema.safeParse({ listingId: ID }).success).toBe(false);
    expect(bucketListItemSchema.safeParse({ bucketListId: ID2 }).success).toBe(false);
    expect(bucketListItemSchema.safeParse({ bucketListId: ID2, listingId: ID, businessId: ID2 }).success).toBe(false);
  });

  it('names a list (1-60 characters)', () => {
    expect(bucketListNameSchema.safeParse({ name: 'I love nature' }).success).toBe(true);
    expect(bucketListNameSchema.safeParse({ name: '   ' }).success).toBe(false);
    expect(bucketListNameSchema.safeParse({ name: 'x'.repeat(61) }).success).toBe(false);
  });
});

describe('profile', () => {
  it('joins and splits names', () => {
    expect(toDisplayName(' Nabeel ', 'Ahmed ')).toBe('Nabeel Ahmed');
    expect(splitDisplayName('Muhammad Ali Khan')).toEqual({ firstName: 'Muhammad Ali', lastName: 'Khan' });
    expect(splitDisplayName('Ayesha')).toEqual({ firstName: 'Ayesha', lastName: '' });
    expect(splitDisplayName('')).toEqual({ firstName: '', lastName: '' });
  });

  it('validates Personal Information', () => {
    expect(personalInfoSchema.parse({ firstName: 'Nabeel', lastName: 'Ahmed', bio: '' })).toEqual({
      firstName: 'Nabeel',
      lastName: 'Ahmed',
      bio: undefined,
      homeCity: undefined,
    });
    expect(personalInfoSchema.safeParse({ firstName: 'Nabeel', lastName: 'Ahmed', bio: 'x'.repeat(501) }).success).toBe(false);
  });
});

describe('reviews', () => {
  it('requires a 1-5 star rating', () => {
    expect(reviewSchema.parse({ bookingId: ID, rating: 5 })).toEqual({ bookingId: ID, rating: 5, body: undefined, photos: [], tags: [] });
    expect(reviewSchema.parse({ bookingId: ID, rating: 4, tags: ['on_time', 'clean'] }).tags).toEqual(['on_time', 'clean']);
    expect(reviewSchema.safeParse({ bookingId: ID, rating: 4, tags: ['rude'] }).success).toBe(false);
    expect(reviewSchema.safeParse({ bookingId: ID, rating: 0 }).error?.issues[0]?.message).toBe('Pick a rating');
    expect(reviewSchema.safeParse({ bookingId: ID, rating: 4.5 }).success).toBe(false);
    expect(reviewSchema.safeParse({ bookingId: ID, rating: 4, photos: ['ftp://x'] }).success).toBe(false);
  });

  it('takes photos as https URLs or storage refs', () => {
    const photos = ['https://cdn.example.com/a.jpg', 'storage://review-photos/u1/b.jpg'];
    expect(reviewSchema.parse({ bookingId: ID, rating: 4, photos }).photos).toEqual(photos);
    expect(reviewSchema.safeParse({ bookingId: ID, rating: 4, photos: ['storage://'] }).success).toBe(false);
  });
});

describe('groups', () => {
  it('parses Create new group with defaults', () => {
    expect(createGroupSchema.parse({ name: 'Hunza Trip', description: 'Road trip in May' })).toMatchObject({
      name: 'Hunza Trip',
      description: 'Road trip in May',
      visibility: 'private',
      isOpenToMatch: false,
      maxMembers: 12,
      interestTagIds: [],
    });
  });

  it('validates names and dates', () => {
    expect(renameGroupSchema.safeParse({ name: 'A' }).error?.issues[0]?.message).toBe(
      'Group name must be at least 2 characters',
    );
    expect(
      createGroupSchema.safeParse({ name: 'Trip', startDate: '2026-05-10', endDate: '2026-05-01' }).error?.issues[0]?.path,
    ).toEqual(['endDate']);
    expect(createGroupSchema.safeParse({ name: 'Trip', maxMembers: 1 }).success).toBe(false);
  });

  it('parses Create plan', () => {
    expect(createPlanSchema.parse({ groupId: ID, kind: 'trip', title: ' Fairy Meadows trek ', place: '' })).toMatchObject({
      title: 'Fairy Meadows trek',
      place: undefined,
      people: [],
      withChecklist: false,
      splitEqually: true,
      listingIds: [],
    });
    expect(createPlanSchema.safeParse({ groupId: ID, kind: 'trip', title: 'X' }).error?.issues[0]?.message).toBe(
      'Plan name must be at least 2 characters',
    );
    expect(
      createPlanSchema.safeParse({ groupId: ID, kind: 'dinner', title: 'Food night', startDate: '2026-07-20', endDate: '2026-07-18' }).error
        ?.issues[0]?.path,
    ).toEqual(['endDate']);
    expect(createPlanSchema.safeParse({ groupId: ID, kind: 'party', title: 'Party' }).success).toBe(false);
  });

  it('parses a checklist task', () => {
    expect(planTaskSchema.parse({ title: ' Power bank ' })).toEqual({ title: 'Power bank', assigneeId: null, dueOn: null });
    expect(planTaskSchema.safeParse({ title: ' ' }).error?.issues[0]?.message).toBe('Task is required');
    expect(planTaskSchema.parse({ title: 'Torch', assigneeId: ID2, dueOn: '2026-07-17' }).assigneeId).toBe(ID2);
  });
});

describe('chat and support', () => {
  it('needs text or an attachment', () => {
    expect(sendMessageSchema.safeParse({ conversationId: ID, body: '  ' }).error?.issues[0]?.message).toBe('Type a message');
    expect(sendMessageSchema.safeParse({ conversationId: ID, attachments: [{ path: `${ID}/photo.jpg` }] }).success).toBe(true);
    expect(sendMessageSchema.parse({ conversationId: ID, body: ' Salam! ' }).body).toBe('Salam!');
  });

  it('validates Give us feedback', () => {
    expect(feedbackSchema.safeParse({ topic: 'app', message: 'The map is great but slow to load.' }).success).toBe(true);
    expect(feedbackSchema.safeParse({ message: 'The map is great.' }).error?.issues[0]?.message).toBe('Pick a topic');
    expect(feedbackSchema.safeParse({ topic: 'app', message: 'meh' }).success).toBe(false);
  });

  it('validates quiz submissions', () => {
    expect(quizSubmissionSchema.safeParse({ answerIds: [ID, ID2] }).success).toBe(true);
    expect(quizSubmissionSchema.safeParse({ answerIds: [ID, ID] }).success).toBe(false);
    expect(quizSubmissionSchema.safeParse({ answerIds: [] }).success).toBe(false);
  });
});
