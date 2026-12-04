import { toGeoPoint } from '../types';
import type { BucketListItemForm, BucketListNameForm, BucketListVisibility, RecommendPlace } from '../validation/discovery';
import type { QuizAnswers, QuizScores } from '../quiz';
import type { ReviewForm } from '../validation/social';
import { LISTING_CARD_SELECT } from './catalog';
import { ApiError, requireUserId, unwrap, unwrapRequired, type MomentSupabaseClient } from './errors';

// Bucket List, Recommend a place, reviews and the Adventure Quiz.

export function createEngagementApi(db: MomentSupabaseClient) {
  /** Lists friends invited me to edit. */
  const editableListIds = async (userId: string) =>
    (await unwrap(db.from('bucket_list_members').select('bucket_list_id').eq('user_id', userId))).map((r) => r.bucket_list_id);
  /** Display names of list owners (bucket_lists.user_id points at auth users, not profiles). */
  const ownerNames = async (ids: string[]) => {
    const unique = [...new Set(ids)];
    if (!unique.length) return new Map<string, string>();
    const rows = await unwrap(db.from('profiles').select('id, display_name').in('id', unique));
    return new Map(rows.map((r) => [r.id, r.display_name]));
  };

  return {
    /**
     * Bucket lists (Figma "Bucket List"): named lists of saved experiences and
     * businesses. A listing can be in several lists; a heart is filled while it
     * is in any of them.
     */
    bucketList: {
      /**
       * My lists and the lists friends invited me to edit, newest first, with
       * item count, the first three items' photos for the collage, the group a
       * list is shared with, and `role` (owner or editor).
       */
      lists: async () => {
        const userId = await requireUserId(db);
        const editable = await editableListIds(userId);
        const rows = await unwrap(
          db
            .from('bucket_lists')
            .select(
              `id, name, visibility, share_token, created_at, updated_at, user_id, group_id,
              group:groups(id, name),
              count:bucket_list_items(count),
              first:bucket_list_items(created_at, listing:listings(media:listing_media(url, sort_order)), business:businesses(cover_url, logo_url))`,
            )
            .or(editable.length ? `user_id.eq.${userId},id.in.(${editable.join(',')})` : `user_id.eq.${userId}`)
            .order('created_at', { ascending: false })
            .order('created_at', { referencedTable: 'first', ascending: true })
            .limit(3, { referencedTable: 'first' }),
        );
        const owners = await ownerNames(rows.filter((r) => r.user_id !== userId).map((r) => r.user_id));
        return rows.map(({ count, first, ...list }) => {
          const photos = first
            .map((item) => {
              const media = [...(item.listing?.media ?? [])].sort((a, b) => a.sort_order - b.sort_order);
              return media[0]?.url ?? item.business?.cover_url ?? item.business?.logo_url ?? null;
            })
            .filter((url): url is string => url !== null);
          return {
            ...list,
            visibility: list.visibility as BucketListVisibility,
            role: (list.user_id === userId ? 'owner' : 'editor') as 'owner' | 'editor',
            ownerName: list.user_id === userId ? null : (owners.get(list.user_id) ?? null),
            itemCount: count[0]?.count ?? 0,
            photos,
            thumbnailUrl: photos[0] ?? null,
          };
        });
      },

      /** One list with its items (listing cards or businesses), oldest first. */
      getList: async (listId: string) => {
        const list = await unwrapRequired(
          db
            .from('bucket_lists')
            .select(
              `id, name, visibility, share_token, created_at, updated_at, user_id, group_id,
              group:groups(id, name, members:group_members(user_id, status, profile:profiles!group_members_user_id_fkey(id, display_name, avatar_url))),
              editors:bucket_list_members(user_id, profile:profiles!bucket_list_members_user_id_fkey(id, display_name, avatar_url)),
              items:bucket_list_items(id, note, created_at, added_by, listing:listings(${LISTING_CARD_SELECT}),
                business:businesses(id, slug, name, logo_url, cover_url, rating_avg, rating_count, provider_type, locations:business_locations(area, city, is_primary)))`,
            )
            .eq('id', listId)
            .order('created_at', { referencedTable: 'bucket_list_items', ascending: true })
            .maybeSingle(),
          'Bucket list',
        );
        const userId = await requireUserId(db);
        const owner = list.user_id === userId ? null : ((await ownerNames([list.user_id])).get(list.user_id) ?? null);
        return {
          ...list,
          visibility: list.visibility as BucketListVisibility,
          role: (list.user_id === userId ? 'owner' : list.editors.some((e) => e.user_id === userId) ? 'editor' : 'viewer') as 'owner' | 'editor' | 'viewer',
          ownerName: owner,
        };
      },

      /** "Plan it with your crew" > Share: show the list to a group's members, or stop (null). Only groups I'm in. */
      shareWithGroup: (listId: string, groupId: string | null) =>
        unwrap(db.from('bucket_lists').update({ group_id: groupId }).eq('id', listId).select('id, group_id').single()),

      /** "Invite to edit": friends from my groups who can add and remove places. */
      inviteEditors: async (listId: string, userIds: string[]) => {
        if (!userIds.length) return [];
        const userId = await requireUserId(db);
        return unwrap(
          db
            .from('bucket_list_members')
            .upsert(userIds.map((id) => ({ bucket_list_id: listId, user_id: id, invited_by: userId })), { onConflict: 'bucket_list_id,user_id', ignoreDuplicates: true })
            .select('user_id'),
        );
      },

      /** The owner removes an editor, or an editor leaves the list. */
      removeEditor: (listId: string, userId: string) =>
        unwrap(db.from('bucket_list_members').delete().eq('bucket_list_id', listId).eq('user_id', userId)),

      createList: async (form: BucketListNameForm & { visibility?: BucketListVisibility }) => {
        const userId = await requireUserId(db);
        return unwrap(
          db
            .from('bucket_lists')
            .insert({ user_id: userId, name: form.name, visibility: form.visibility ?? 'private' })
            .select('id, name, visibility, share_token, created_at, updated_at')
            .single(),
        );
      },

      /** "Only me" or "Shared". Sharing a link makes a list shared. */
      setVisibility: (listId: string, visibility: BucketListVisibility) =>
        unwrap(db.from('bucket_lists').update({ visibility }).eq('id', listId).select('id, visibility').single()),

      renameList: (listId: string, form: BucketListNameForm) =>
        unwrap(db.from('bucket_lists').update({ name: form.name }).eq('id', listId).select('id, name').single()),

      /** Deletes the list and everything saved in it. */
      deleteList: (listId: string) => unwrap(db.from('bucket_lists').delete().eq('id', listId)),

      /** Saves into a list; on a friend's list the item still belongs to its owner, with `added_by` me. */
      addItem: async (form: BucketListItemForm) => {
        const userId = await requireUserId(db);
        const list = await unwrapRequired(db.from('bucket_lists').select('user_id').eq('id', form.bucketListId).maybeSingle(), 'Bucket list');
        return unwrap(
          db
            .from('bucket_list_items')
            .insert({
              bucket_list_id: form.bucketListId,
              user_id: list.user_id,
              added_by: userId,
              listing_id: form.listingId ?? null,
              business_id: form.businessId ?? null,
              note: form.note ?? null,
            })
            .select()
            .single(),
        );
      },

      /** Takes a listing out of one list (other lists keep it). */
      removeListing: (listId: string, listingId: string) =>
        unwrap(db.from('bucket_list_items').delete().eq('bucket_list_id', listId).eq('listing_id', listingId)),

      /** Takes a business out of one list. */
      removeBusiness: (listId: string, businessId: string) =>
        unwrap(db.from('bucket_list_items').delete().eq('bucket_list_id', listId).eq('business_id', businessId)),

      removeItem: (itemId: string) => unwrap(db.from('bucket_list_items').delete().eq('id', itemId)),

      moveItem: (itemId: string, toListId: string) =>
        unwrap(db.from('bucket_list_items').update({ bucket_list_id: toListId }).eq('id', itemId).select().single()),

      updateNote: (itemId: string, note: string | null) =>
        unwrap(db.from('bucket_list_items').update({ note }).eq('id', itemId)),

      /** What is saved where, to fill hearts and tick lists: id -> list ids holding it. */
      savedIds: async () => {
        const userId = await requireUserId(db);
        const editable = await editableListIds(userId);
        const rows = await unwrap(
          db
            .from('bucket_list_items')
            .select('bucket_list_id, listing_id, business_id')
            .or(editable.length ? `user_id.eq.${userId},bucket_list_id.in.(${editable.join(',')})` : `user_id.eq.${userId}`),
        );
        const listings = new Map<string, string[]>();
        const businesses = new Map<string, string[]>();
        for (const r of rows) {
          const [map, key] = r.listing_id ? [listings, r.listing_id] : [businesses, r.business_id as string];
          map.set(key, [...(map.get(key) ?? []), r.bucket_list_id]);
        }
        return { listings, businesses };
      },
    },

    /** "Recommend a service". */
    recommendPlace: async (form: RecommendPlace) => {
      const userId = await requireUserId(db);
      return unwrap(
        db
          .from('place_recommendations')
          .insert({
            user_id: userId,
            name: form.name,
            city: form.city,
            category_id: form.categoryId ?? null,
            address: form.address ?? null,
            contact_phone: form.contactPhone ?? null,
            // The type picker has no column of its own; keep it with the note for the Moment team.
            note: [`Type: ${form.kind === 'experience' ? 'Things to do' : 'Business services'}`, form.note]
              .filter(Boolean)
              .join('\n'),
            geo: form.location ? toGeoPoint(form.location.lat, form.location.lng) : null,
          })
          .select('id, status, created_at')
          .single(),
      );
    },

    reviews: {
      /** "Write a review" for a completed booking. Business, listing and staff are filled from the booking. */
      create: async (form: ReviewForm) => {
        const userId = await requireUserId(db);
        const booking = await unwrapRequired(
          db.from('bookings').select('id, business_id, listing_id').eq('id', form.bookingId).maybeSingle(),
          'Booking',
        );
        return unwrap(
          db
            .from('reviews')
            .insert({
              author_id: userId,
              booking_id: booking.id,
              business_id: booking.business_id,
              listing_id: booking.listing_id,
              rating: form.rating,
              body: form.body ?? null,
              photos: form.photos,
              tags: form.tags,
            })
            .select()
            .single(),
        );
      },

      update: (reviewId: string, form: Pick<ReviewForm, 'rating' | 'body' | 'photos'>) =>
        unwrap(
          db.from('reviews').update({ rating: form.rating, body: form.body ?? null, photos: form.photos }).eq('id', reviewId).select().single(),
        ),

      remove: (reviewId: string) => unwrap(db.from('reviews').delete().eq('id', reviewId)),

      /**
       * My completed visits to this business that have no review yet, newest
       * first. Empty means "You can review after your visit".
       */
      reviewableBookings: (businessId: string) => unwrap(db.rpc('reviewable_bookings', { p_business_id: businessId })),

      /**
       * Uploads one review photo to `review-photos/<user_id>/...` and returns its
       * storage ref (`storage://review-photos/...`), ready for `photos` on
       * `create`; `api.media.url` turns it into a URL on any client.
       */
      uploadPhoto: async (file: { body: ArrayBuffer; contentType: string; extension: string }) => {
        const userId = await requireUserId(db);
        const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${file.extension}`;
        const { error } = await db.storage.from('review-photos').upload(path, file.body, { contentType: file.contentType });
        if (error) throw new ApiError('network', `Could not upload the photo: ${error.message}`, undefined, undefined, error);
        return `storage://review-photos/${path}`;
      },
    },

    /**
     * Adventure Quiz v2. The questions and types live in the data file
     * (`quiz/adventure-quiz.json`); the app scores the answers and the server
     * works out the type and badge. Earlier results are kept (stats, drift).
     */
    quiz: {
      /** Saves a finished quiz: four 0 to 100 scores and the answers. */
      save: async (scores: QuizScores, answers: QuizAnswers) =>
        unwrapRequired(
          db.rpc('save_quiz_result', {
            p_pace: scores.pace,
            p_setting: scores.setting,
            p_company: scores.company,
            p_style: scores.style,
            p_answers: answers,
          }),
          'Your type was not saved',
        ),

      /** "Does this feel like you?": new bars (or a picked type) on the latest result. */
      adjust: async (resultId: string, scores: QuizScores) =>
        unwrapRequired(
          db.rpc('adjust_quiz_result', {
            p_result_id: resultId,
            p_pace: scores.pace,
            p_setting: scores.setting,
            p_company: scores.company,
            p_style: scores.style,
          }),
          'Your type was not saved',
        ),

      /** My results, newest first: v2 (scores and type) and older v1 results (badge only). */
      history: async (limit = 12) => {
        const userId = await requireUserId(db);
        return unwrap(
          db
            .from('quiz_results')
            .select('id, quiz_version, pace, setting, company, style, type_code, adjusted, taken_at, badge:badges(code, name, description)')
            .eq('user_id', userId)
            .order('taken_at', { ascending: false })
            .order('id', { ascending: false })
            .limit(limit),
        );
      },

      /** Adventure stats counters: completed bookings and Group Trips, reviews written and their average. */
      stats: async () => {
        const raw = (await unwrap(db.rpc('adventure_stats'))) as Record<string, unknown> | null;
        const num = (v: unknown) => (typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : 0);
        return {
          bookings: num(raw?.bookings),
          trips: num(raw?.trips),
          reviews: num(raw?.reviews),
          rating: raw?.rating == null ? null : num(raw.rating),
        };
      },

      /** Group personality: each active member's latest v2 scores (nulls without a type). */
      groupMembers: (groupId: string) => unwrap(db.rpc('group_personality', { p_group_id: groupId })),
    },
  };
}
