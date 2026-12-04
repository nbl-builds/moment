import type { RealtimeChannel } from '@supabase/supabase-js';
import type { Message, TablesInsert, TablesUpdate } from '../types';
import type { CreateGroupForm, FeedbackForm, GroupSettings, GroupType, SendMessageForm } from '../validation/social';
import { FEEDBACK_TOPIC_LABELS } from '../validation/social';
import { LISTING_CARD_SELECT, type PageOptions } from './catalog';
import { ApiError, requireUserId, unwrap, unwrapRequired, type MomentSupabaseClient } from './errors';

// Groups, chat and support.

/** Safety settings for public groups; private by default, so they are optional when creating. */
type GroupSafety = 'requiresApproval' | 'verifiedOnly' | 'womenOnly' | 'hidePhone';

export function createGroupsApi(db: MomentSupabaseClient) {
  return {
    /** "Create new group". The owner membership and group chat are created by trigger. */
    create: async (form: Omit<CreateGroupForm, GroupSafety> & Partial<Pick<CreateGroupForm, GroupSafety>>) => {
      const userId = await requireUserId(db);
      return unwrap(
        db
          .from('groups')
          .insert({
            owner_id: userId,
            name: form.name,
            description: form.description ?? null,
            destination_city: form.destinationCity ?? null,
            start_date: form.startDate ?? null,
            end_date: form.endDate ?? null,
            visibility: form.visibility,
            is_open_to_match: form.isOpenToMatch,
            max_members: form.maxMembers,
            interest_tag_ids: form.interestTagIds,
            cover_url: form.coverUrl ?? null,
            type: form.type ?? null,
            // Women only is enforced by approval until gender is known (CNIC verification).
            requires_approval: (form.requiresApproval ?? true) || (form.womenOnly ?? false),
            verified_only: form.verifiedOnly ?? false,
            women_only: form.womenOnly ?? false,
            hide_phone: form.hidePhone ?? true,
          })
          .select()
          .single(),
      );
    },

    /** Groups list: my groups (active or invited), newest first, with member avatars. */
    listMine: async () => {
      const userId = await requireUserId(db);
      return unwrap(
        db
          .from('group_members')
          .select(
            `role, status, invited_by, group:groups!inner(id, name, description, cover_url, created_at, owner_id, visibility, sharing_enabled, type,
              start_date, end_date, destination_city, invite_token, invite_code, trip_slot_id, host_business_id,
              members:group_members(user_id, status, role, profile:profiles!group_members_user_id_fkey(id, display_name, avatar_url)))`,
          )
          .eq('user_id', userId)
          .in('status', ['active', 'invited'])
          .order('created_at', { referencedTable: 'groups', ascending: false }),
      );
    },

    /** "Upload Cover Photo": into `group-covers/<user_id>/...`; returns the storage ref for `create`. */
    uploadCover: async (file: { body: ArrayBuffer; contentType: string; extension: string }) => {
      const userId = await requireUserId(db);
      const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${file.extension}`;
      const { error } = await db.storage.from('group-covers').upload(path, file.body, { contentType: file.contentType });
      if (error) throw new ApiError('network', `Could not upload the photo: ${error.message}`, undefined, undefined, error);
      return `storage://group-covers/${path}`;
    },

    get: (groupId: string) =>
      unwrapRequired(
        db
          .from('groups')
          .select(
            `*, members:group_members(user_id, role, status, interest_tag_ids, joined_at,
              profile:profiles!group_members_user_id_fkey(id, display_name, avatar_url, badge:badges!profiles_personality_badge_fk(code, name)))`,
          )
          .eq('id', groupId)
          .maybeSingle(),
        'Group',
      ),

    rename: (groupId: string, name: string) => unwrap(db.from('groups').update({ name }).eq('id', groupId)),

    /**
     * Group Settings. Making a group private also takes it out of Group Match
     * (matching needs a public group); opening it to match makes it public.
     */
    updateSettings: (groupId: string, s: GroupSettings) => {
      const patch: TablesUpdate<'groups'> = {};
      if (s.visibility !== undefined) patch.visibility = s.visibility;
      if (s.visibility === 'private') patch.is_open_to_match = false;
      if (s.isOpenToMatch !== undefined) {
        patch.is_open_to_match = s.isOpenToMatch;
        if (s.isOpenToMatch) patch.visibility = 'public';
      }
      if (s.sharingEnabled !== undefined) patch.sharing_enabled = s.sharingEnabled;
      if (s.likesVisibility !== undefined) patch.likes_visibility = s.likesVisibility;
      return unwrap(db.from('groups').update(patch).eq('id', groupId));
    },

    /** "Liked by group": experiences and businesses members saved to the group, newest first (RLS applies likes visibility). */
    likes: (groupId: string) =>
      unwrap(
        db
          .from('group_likes')
          .select(
            `id, user_id, created_at, listing:listings(${LISTING_CARD_SELECT}), business:businesses(id, slug, name, logo_url, cover_url, rating_avg, rating_count),
            profile:profiles!group_likes_user_id_fkey(id, display_name, avatar_url)`,
          )
          .eq('group_id', groupId)
          .order('created_at', { ascending: false }),
      ),

    /** Save an experience (or a business) to a group. Saving twice is a no-op. */
    like: async (groupId: string, target: { listingId: string } | { businessId: string }) => {
      const userId = await requireUserId(db);
      const row: TablesInsert<'group_likes'> = {
        group_id: groupId,
        user_id: userId,
        listing_id: 'listingId' in target ? target.listingId : null,
        business_id: 'businessId' in target ? target.businessId : null,
      };
      const { error } = await db.from('group_likes').insert(row);
      if (error && error.code !== '23505') throw new ApiError('network', error.message, undefined, undefined, error);
    },

    /** "Add to Groups" ticks: my groups where I already saved this experience or business. */
    likedGroupIds: async (target: { listingId: string } | { businessId: string }) => {
      const userId = await requireUserId(db);
      let q = db.from('group_likes').select('group_id').eq('user_id', userId);
      q = 'listingId' in target ? q.eq('listing_id', target.listingId) : q.eq('business_id', target.businessId);
      return (await unwrap(q)).map((r) => r.group_id);
    },

    unlike: async (groupId: string, target: { listingId: string } | { businessId: string }) => {
      const userId = await requireUserId(db);
      let q = db.from('group_likes').delete().eq('group_id', groupId).eq('user_id', userId);
      q = 'listingId' in target ? q.eq('listing_id', target.listingId) : q.eq('business_id', target.businessId);
      return unwrap(q);
    },

    /** Group page > Group Match: groups to match with, and whether this group already asked. */
    matches: async (groupId: string) => {
      const groups = await unwrap(db.rpc('group_matches', { p_group_id: groupId }));
      if (!groups.length) return [];
      // Faces for each card ("Liked by"): members of public groups are readable.
      const members = await unwrap(
        db
          .from('group_members')
          .select('group_id, role, profile:profiles!group_members_user_id_fkey(id, display_name, avatar_url)')
          .in('group_id', groups.map((g) => g.id))
          .eq('status', 'active'),
      );
      return groups.map((g) => ({
        ...g,
        members: members.filter((m) => m.group_id === g.id && m.profile).map((m) => m.profile!),
      }));
    },

    /** Heart on a Group Match card. */
    sendMatch: async (fromGroupId: string, toGroupId: string) => {
      const userId = await requireUserId(db);
      const { error } = await db.from('group_match_requests').insert({ from_group_id: fromGroupId, to_group_id: toGroupId, created_by: userId });
      if (error && error.code !== '23505') throw new ApiError('network', error.message, undefined, undefined, error);
    },

    /** Take back a pending match request. */
    withdrawMatch: (fromGroupId: string, toGroupId: string) =>
      unwrap(db.from('group_match_requests').delete().eq('from_group_id', fromGroupId).eq('to_group_id', toGroupId)),

    /** Group page > Recommended Group: listing cards ranked for the whole group. */
    recommendations: async (groupId: string, limit = 10) => {
      const ranked = await unwrap(db.rpc('group_recommendations', { p_group_id: groupId, p_limit: limit }));
      const ids = ranked.map((r) => r.listing_id);
      if (!ids.length) return [];
      const rows = await unwrap(db.from('listings').select(LISTING_CARD_SELECT).in('id', ids).order('sort_order', { referencedTable: 'listing_media' }));
      const byId = new Map(rows.map((r) => [r.id, r]));
      return ids.map((id) => byId.get(id)).filter((r): r is (typeof rows)[number] => Boolean(r));
    },

    /** Invite others: Moment users by name or exact phone number. */
    findPeople: (query: string) => unwrap(db.rpc('find_people', { p_query: query })),

    /** Invite people (they see the group as invited until they accept). Already in the group: skipped. */
    invite: async (groupId: string, userIds: string[]) => {
      const me = await requireUserId(db);
      if (!userIds.length) return;
      const { error } = await db
        .from('group_members')
        .upsert(userIds.map((id) => ({ group_id: groupId, user_id: id, role: 'member' as const, status: 'invited' as const, invited_by: me })), {
          onConflict: 'group_id,user_id',
          ignoreDuplicates: true,
        });
      if (error) throw new ApiError('network', error.message, undefined, undefined, error);
    },

    /** Members sheet: admins remove a member (not the owner). */
    removeMember: (groupId: string, userId: string) => unwrap(db.from('group_members').delete().eq('group_id', groupId).eq('user_id', userId)),

    remove: (groupId: string) => unwrap(db.from('groups').delete().eq('id', groupId)),

    /** Group Match. */
    findMatching: ({ city, start, end, limit = 20 }: { city?: string; start?: string; end?: string; limit?: number } = {}) =>
      unwrap(db.rpc('find_matching_groups', { p_city: city, p_start: start, p_end: end, p_limit: limit })),

    /** Ask to join a public group; a group admin approves. */
    requestToJoin: async (groupId: string) => {
      const userId = await requireUserId(db);
      return unwrap(db.from('group_members').insert({ group_id: groupId, user_id: userId, status: 'requested', role: 'member' }));
    },

    /** Group interest picker (Create group 2): tags with a section, in picker order. */
    interestTags: () =>
      unwrap(db.from('tags').select('id, slug, name, interest_group').not('interest_group', 'is', null).order('name')),

    /** Discover groups (1977:4443): public groups, near a city first. Guests can browse. */
    discover: ({ city, query, tag, womenOnly = false, limit = 30 }: { city?: string | null; query?: string; tag?: string | null; womenOnly?: boolean; limit?: number } = {}) =>
      unwrap(
        db.rpc('discover_groups', {
          p_city: city ?? undefined,
          p_query: query || undefined,
          p_tag: tag ?? undefined,
          p_women_only: womenOnly,
          p_limit: limit,
        }),
      ),

    /** "Join" on a public group: 'active' straight away, or 'requested' when the group approves each request. */
    joinPublic: (groupId: string, interestTagIds: string[] = []) =>
      unwrap(db.rpc('join_public_group', { p_group_id: groupId, p_interest_tag_ids: interestTagIds })),

    /** Join from invite (1979:4248): the group behind an invite code (8 characters, any case) or an old invite token. Null when it's wrong. */
    invitePreview: async (token: string) => {
      const rows = await unwrap(db.rpc('group_invite_preview', { p_token: token }));
      return rows[0] ?? null;
    },

    /** "Join <group>" from an invite link; returns the group id. */
    joinByInvite: (token: string, interestTagIds: string[] = []) =>
      unwrap(db.rpc('join_group_by_invite', { p_token: token, p_interest_tag_ids: interestTagIds })),

    /** Join requests (1979:4407), for group admins. */
    joinRequests: (groupId: string) => unwrap(db.rpc('group_join_requests', { p_group_id: groupId })),

    /** Approve (becomes an active member) or decline (the request is removed). */
    decideRequest: (groupId: string, userId: string, approve: boolean) =>
      approve
        ? unwrap(db.from('group_members').update({ status: 'active' }).eq('group_id', groupId).eq('user_id', userId).eq('status', 'requested'))
        : unwrap(db.from('group_members').delete().eq('group_id', groupId).eq('user_id', userId).eq('status', 'requested')),

    /** Group type and safety (Members > settings rows). Women only always needs approval. */
    updateSafety: (
      groupId: string,
      s: Partial<{ type: GroupType; visibility: 'public' | 'private'; requiresApproval: boolean; verifiedOnly: boolean; womenOnly: boolean; hidePhone: boolean }>,
    ) => {
      const patch: TablesUpdate<'groups'> = {};
      if (s.type !== undefined) patch.type = s.type;
      if (s.visibility !== undefined) {
        patch.visibility = s.visibility;
        if (s.visibility === 'private') patch.is_open_to_match = false;
      }
      if (s.requiresApproval !== undefined) patch.requires_approval = s.requiresApproval;
      if (s.verifiedOnly !== undefined) patch.verified_only = s.verifiedOnly;
      if (s.womenOnly !== undefined) {
        patch.women_only = s.womenOnly;
        if (s.womenOnly) patch.requires_approval = true;
      }
      if (s.hidePhone !== undefined) patch.hide_phone = s.hidePhone;
      return unwrap(db.from('groups').update(patch).eq('id', groupId).select('id').single());
    },

    /** "Your group's vibe" > Edit: my own interests in this group. */
    setMyInterests: async (groupId: string, interestTagIds: string[]) => {
      const userId = await requireUserId(db);
      return unwrap(db.from('group_members').update({ interest_tag_ids: interestTagIds }).eq('group_id', groupId).eq('user_id', userId));
    },

    /** Make or remove an admin (owners and admins). Ownership is not handed over from the app. */
    setRole: (groupId: string, userId: string, role: 'admin' | 'member') =>
      unwrap(db.from('group_members').update({ role }).eq('group_id', groupId).eq('user_id', userId).select('user_id').single()),

    /** Phone numbers members can see, only when the group does not hide them. */
    memberPhones: (groupId: string) => unwrap(db.rpc('group_member_phones', { p_group_id: groupId })),

    /** The group chat (made with the group). */
    conversationId: async (groupId: string) => {
      const row = await unwrapRequired(db.from('conversations').select('id').eq('group_id', groupId).eq('type', 'group').maybeSingle(), 'Group chat');
      return row.id;
    },

    /**
     * For you > "Picked for <group>": listings that fit the group's type and
     * interests (and members' quiz badges), with how many members they fit.
     */
    picks: async (groupId: string, limit = 10) => {
      const picks = await unwrap(db.rpc('group_picks', { p_group_id: groupId, p_limit: limit }));
      if (!picks.length) return [];
      const rows = await unwrap(
        db.from('listings').select(LISTING_CARD_SELECT).in('id', picks.map((p) => p.listing_id)).order('sort_order', { referencedTable: 'listing_media' }),
      );
      const byId = new Map(rows.map((r) => [r.id, r]));
      return picks.flatMap((p) => {
        const listing = byId.get(p.listing_id);
        return listing ? [{ listing, fits: p.fits, members: p.members }] : [];
      });
    },

    /** Suggestions (1973:3910): newest first, with who suggested, the listing or business, and every vote. */
    suggestions: (groupId: string) =>
      unwrap(
        db
          .from('group_suggestions')
          .select(
            `id, group_id, note, status, decided_at, created_at, suggested_by,
              suggester:profiles!group_suggestions_suggested_by_fkey(id, display_name, avatar_url),
              listing:listings(${LISTING_CARD_SELECT}),
              business:businesses(id, slug, name, logo_url, cover_url, provider_type, rating_avg, rating_count, locations:business_locations(area, city, is_primary)),
              votes:group_suggestion_votes(user_id, vote, created_at)`,
          )
          .eq('group_id', groupId)
          .order('created_at', { ascending: false }),
      ),

    /** Groups home "Voting now": open suggestions in these groups, newest first, with who voted. */
    openVotes: (groupIds: string[]) =>
      groupIds.length
        ? unwrap(
            db
              .from('group_suggestions')
              .select('id, group_id, created_at, listing:listings(title), business:businesses(name), votes:group_suggestion_votes(user_id)')
              .in('group_id', groupIds)
              .eq('status', 'open')
              .order('created_at', { ascending: false }),
          )
        : Promise.resolve([]),

    /** "Suggest to a group" (1977:4265): also posts a card in the group chat. */
    suggest: (form: { groupId: string; listingId?: string; businessId?: string; note?: string | null }) =>
      unwrap(
        db
          .from('group_suggestions')
          .insert({ group_id: form.groupId, listing_id: form.listingId ?? null, business_id: form.businessId ?? null, note: form.note?.trim() || null })
          .select('id')
          .single(),
      ),

    /** "I'm in" (yes), "Not for me" (no), or null to take the vote back. */
    vote: async (suggestionId: string, vote: 'yes' | 'no' | null) => {
      const userId = await requireUserId(db);
      if (vote === null) {
        return unwrap(db.from('group_suggestion_votes').delete().eq('suggestion_id', suggestionId).eq('user_id', userId));
      }
      return unwrap(
        db.from('group_suggestion_votes').upsert({ suggestion_id: suggestionId, user_id: userId, vote }, { onConflict: 'suggestion_id,user_id' }),
      );
    },

    /** The suggester or an admin marks a suggestion decided (going ahead) or drops it. */
    decideSuggestion: (suggestionId: string, status: 'decided' | 'dropped') =>
      unwrap(db.rpc('decide_group_suggestion', { p_suggestion_id: suggestionId, p_status: status })),

    /** Votes started in the chat, with every member's choice. */
    polls: (pollIds: string[]) =>
      pollIds.length
        ? unwrap(
            db
              .from('group_polls')
              .select('id, group_id, question, options, closed_at, created_at, created_by, votes:group_poll_votes(user_id, option_index)')
              .in('id', pollIds),
          )
        : Promise.resolve([]),

    /** "Start a vote" in the chat: 2 to 4 options; posts a vote card. Returns the poll id. */
    startPoll: (groupId: string, question: string, options: string[]) =>
      unwrap(db.rpc('start_group_poll', { p_group_id: groupId, p_question: question.trim(), p_options: options.map((o) => o.trim()) })),

    /** Pick an option on a chat vote; null takes the vote back. */
    votePoll: async (pollId: string, optionIndex: number | null) => {
      const userId = await requireUserId(db);
      if (optionIndex === null) return unwrap(db.from('group_poll_votes').delete().eq('poll_id', pollId).eq('user_id', userId));
      return unwrap(
        db.from('group_poll_votes').upsert({ poll_id: pollId, user_id: userId, option_index: optionIndex }, { onConflict: 'poll_id,user_id' }),
      );
    },

    /** People I share a group with ("Invite to edit" on a bucket list). */
    myPeople: () => unwrap(db.rpc('my_group_people')),

    /** Bucket lists shared with this group (For you). */
    sharedLists: (groupId: string) =>
      unwrap(
        db
          .from('bucket_lists')
          .select('id, name, user_id, count:bucket_list_items(count)')
          .eq('group_id', groupId)
          .order('updated_at', { ascending: false }),
      ),

    /** Accept an invite, or leave. */
    setMyStatus: async (groupId: string, status: 'active' | 'left') => {
      const userId = await requireUserId(db);
      return unwrap(db.from('group_members').update({ status }).eq('group_id', groupId).eq('user_id', userId));
    },
  };
}

export interface ChatMessageEvent {
  type: 'INSERT' | 'UPDATE';
  message: Message;
}

export function createChatApi(db: MomentSupabaseClient) {
  return {
    /** Chat list: conversations I take part in, latest first. Business inboxes come from `business.inbox`. */
    listConversations: async ({ limit = 30, offset = 0 }: PageOptions = {}) => {
      const userId = await requireUserId(db);
      return unwrap(
        db
          .from('conversation_participants')
          .select(
            `last_read_at, is_muted,
            conversation:conversations!inner(id, type, last_message_at, booking_id,
              business:businesses(id, name, logo_url), group:groups(id, name, cover_url),
              participants:conversation_participants(user_id, profile:profiles(id, display_name, avatar_url)))`,
          )
          .eq('user_id', userId)
          .order('last_message_at', { referencedTable: 'conversations', ascending: false, nullsFirst: false })
          .range(offset, offset + limit - 1),
      );
    },

    startDirect: (userId: string) => unwrap(db.rpc('start_direct_conversation', { p_user_id: userId })),

    /** "Chat with business" from a listing or booking. */
    startWithBusiness: (businessId: string, bookingId?: string) =>
      unwrap(db.rpc('start_business_conversation', { p_business_id: businessId, p_booking_id: bookingId })),

    /** Messages newest first; pass `before` (a created_at) to page back. */
    listMessages: (conversationId: string, { before, limit = 50 }: { before?: string; limit?: number } = {}) => {
      let q = db
        .from('messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
        .limit(limit);
      if (before) q = q.lt('created_at', before);
      return unwrap(q);
    },

    /** Send as yourself, or as a business (`asBusinessId`) from the shared inbox. */
    send: async (form: SendMessageForm, asBusinessId?: string) => {
      const userId = await requireUserId(db);
      return unwrap(
        db
          .from('messages')
          .insert({
            conversation_id: form.conversationId,
            sender_id: userId,
            sender_business_id: asBusinessId ?? null,
            body: form.body ?? null,
            attachments: form.attachments,
          })
          .select()
          .single(),
      );
    },

    markRead: async (conversationId: string) => {
      const userId = await requireUserId(db);
      return unwrap(
        db
          .from('conversation_participants')
          .update({ last_read_at: new Date().toISOString() })
          .eq('conversation_id', conversationId)
          .eq('user_id', userId),
      );
    },

    /**
     * Uploads a photo to `chat-attachments/<conversation_id>/...` (participants
     * only) and returns the attachment to pass to `send`.
     */
    uploadAttachment: async (conversationId: string, file: { body: ArrayBuffer; contentType: string; extension: string }) => {
      const path = `${conversationId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${file.extension}`;
      const { error } = await db.storage.from('chat-attachments').upload(path, file.body, { contentType: file.contentType });
      if (error) throw new ApiError('network', `Could not upload the photo: ${error.message}`, undefined, undefined, error);
      return { path, mimeType: file.contentType };
    },

    /** A short-lived URL for a chat attachment (the bucket is private). */
    attachmentUrl: async (path: string, expiresInSeconds = 3600) => {
      const { data, error } = await db.storage.from('chat-attachments').createSignedUrl(path, expiresInSeconds);
      if (error) throw new ApiError('network', error.message, undefined, undefined, error);
      return data.signedUrl;
    },

    /**
     * A conversation's live channel: new and edited messages from the server,
     * plus "typing" events other participants broadcast. `typing()` tells the
     * others you are typing (throttle it). Call `leave()` when done.
     */
    join: (
      conversationId: string,
      on: {
        message?: (event: ChatMessageEvent) => void;
        typing?: (e: { userId: string }) => void;
        /** Group chats: someone voted on a chat vote or a suggestion (refetch it). */
        vote?: (e: { kind: 'poll' | 'suggestion'; id: string }) => void;
        /** Who has this chat open right now (Realtime presence; you included once tracked). */
        online?: (userIds: string[]) => void;
      },
      me?: string,
    ) => {
      let channel: RealtimeChannel | undefined;
      let closed = false;
      void db.realtime.setAuth().then(() => {
        if (closed) return;
        channel = db
          .channel(`conversation:${conversationId}`, {
            config: { private: true, broadcast: { self: false }, ...(me && on.online ? { presence: { key: me } } : {}) },
          })
          .on('presence', { event: 'sync' }, () => {
            if (channel) on.online?.(Object.keys(channel.presenceState()));
          })
          .on('broadcast', { event: 'INSERT' }, ({ payload }) => {
            const record = (payload as { record?: Message }).record;
            if (record) on.message?.({ type: 'INSERT', message: record });
          })
          .on('broadcast', { event: 'UPDATE' }, ({ payload }) => {
            const record = (payload as { record?: Message }).record;
            if (record) on.message?.({ type: 'UPDATE', message: record });
          })
          .on('broadcast', { event: 'typing' }, ({ payload }) => {
            const userId = (payload as { userId?: string }).userId;
            if (userId && userId !== me) on.typing?.({ userId });
          })
          .on('broadcast', { event: 'vote' }, ({ payload }) => {
            const { kind, id } = payload as { kind?: string; id?: string };
            if ((kind === 'poll' || kind === 'suggestion') && id) on.vote?.({ kind, id });
          })
          .subscribe((status) => {
            if (status === 'SUBSCRIBED' && me && on.online && channel) void channel.track({ online_at: new Date().toISOString() });
          });
      });
      return {
        typing: () => {
          if (channel && me) void channel.send({ type: 'broadcast', event: 'typing', payload: { userId: me } });
        },
        leave: () => {
          closed = true;
          if (channel) void db.removeChannel(channel);
        },
      };
    },

    /**
     * Live messages for one conversation over the private `conversation:<id>`
     * channel (authorised by RLS on realtime.messages). Returns an unsubscribe function.
     */
    subscribe: (conversationId: string, onMessage: (event: ChatMessageEvent) => void): (() => void) => {
      let channel: RealtimeChannel | undefined;
      let closed = false;
      void db.realtime.setAuth().then(() => {
        if (closed) return;
        channel = db
          .channel(`conversation:${conversationId}`, { config: { private: true } })
          .on('broadcast', { event: 'INSERT' }, ({ payload }) => {
            const record = (payload as { record?: Message }).record;
            if (record) onMessage({ type: 'INSERT', message: record });
          })
          .on('broadcast', { event: 'UPDATE' }, ({ payload }) => {
            const record = (payload as { record?: Message }).record;
            if (record) onMessage({ type: 'UPDATE', message: record });
          })
          .subscribe();
      });
      return () => {
        closed = true;
        if (channel) void db.removeChannel(channel);
      };
    },
  };
}

export function createSupportApi(db: MomentSupabaseClient) {
  return {
    /** "Give us feedback" and Support: opens a ticket with the first message. */
    submitFeedback: async (form: FeedbackForm) => {
      const userId = await requireUserId(db);
      const ticket = await unwrap(
        db
          .from('support_tickets')
          .insert({
            user_id: userId,
            subject: `Feedback: ${FEEDBACK_TOPIC_LABELS[form.topic]}`,
            booking_id: form.bookingId ?? null,
            business_id: form.businessId ?? null,
          })
          .select()
          .single(),
      );
      await unwrap(db.from('support_messages').insert({ ticket_id: ticket.id, sender_id: userId, body: form.message }));
      return ticket;
    },

    /** Contact Moment Support: opens a ticket with the first message. */
    openTicket: async (subject: string, body: string) => {
      const userId = await requireUserId(db);
      const ticket = await unwrap(db.from('support_tickets').insert({ user_id: userId, subject }).select().single());
      await unwrap(db.from('support_messages').insert({ ticket_id: ticket.id, sender_id: userId, body }));
      return ticket;
    },

    listTickets: async () => {
      const userId = await requireUserId(db);
      return unwrap(db.from('support_tickets').select('*').eq('user_id', userId).order('updated_at', { ascending: false }));
    },

    listMessages: (ticketId: string) =>
      unwrap(db.from('support_messages').select('*').eq('ticket_id', ticketId).order('created_at')),

    reply: async (ticketId: string, body: string) => {
      const userId = await requireUserId(db);
      return unwrap(db.from('support_messages').insert({ ticket_id: ticketId, sender_id: userId, body }).select().single());
    },
  };
}
