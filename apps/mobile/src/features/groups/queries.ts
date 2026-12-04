import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/features/auth/use-session';
import { api } from '@/lib/api';

export type MyGroupRow = Awaited<ReturnType<typeof api.groups.listMine>>[number];
export type GroupDetail = Awaited<ReturnType<typeof api.groups.get>>;
export type DiscoverGroup = Awaited<ReturnType<typeof api.groups.discover>>[number];
export type InvitePreview = NonNullable<Awaited<ReturnType<typeof api.groups.invitePreview>>>;
export type JoinRequest = Awaited<ReturnType<typeof api.groups.joinRequests>>[number];
export type Person = { id: string; display_name: string; avatar_url: string | null };
export type Face = { id: string; display_name: string; avatar_url: string | null };

export const groupKeys = {
  all: ['groups'] as const,
  mine: (userId: string | undefined) => ['groups', 'mine', userId] as const,
  detail: (id: string) => ['groups', 'detail', id] as const,
  discover: (args: object) => ['groups', 'discover', args] as const,
  invite: (token: string) => ['groups', 'invite', token] as const,
  requests: (id: string) => ['groups', 'requests', id] as const,
  interests: ['groups', 'interests'] as const,
};

export function useMyGroups() {
  const userId = useSession()?.user.id;
  return useQuery({ queryKey: groupKeys.mine(userId), queryFn: () => api.groups.listMine(), enabled: Boolean(userId) });
}

export function useGroup(id: string | undefined) {
  const userId = useSession()?.user.id;
  return useQuery({ queryKey: [...groupKeys.detail(id ?? ''), userId], queryFn: () => api.groups.get(id as string), enabled: Boolean(id && userId) });
}

/** Interest picker tags (Create group 2, Join from invite). Rarely change. */
export function useInterestTags() {
  return useQuery({ queryKey: groupKeys.interests, queryFn: () => api.groups.interestTags(), staleTime: 60 * 60 * 1000 });
}

/** Public groups (Discover, Popular public groups). Guests can browse. */
export function useDiscoverGroups(args: { city?: string | null; query?: string; tag?: string | null; womenOnly?: boolean; limit?: number }, enabled = true) {
  const userId = useSession()?.user.id;
  return useQuery({ queryKey: [...groupKeys.discover(args), userId], queryFn: () => api.groups.discover(args), enabled, placeholderData: (prev) => prev });
}

export function useInvitePreview(token: string | undefined) {
  const userId = useSession()?.user.id;
  return useQuery({ queryKey: [...groupKeys.invite(token ?? ''), userId], queryFn: () => api.groups.invitePreview(token as string), enabled: Boolean(token && userId) });
}

export function useJoinRequests(groupId: string | undefined, enabled = true) {
  return useQuery({ queryKey: groupKeys.requests(groupId ?? ''), queryFn: () => api.groups.joinRequests(groupId as string), enabled: Boolean(groupId) && enabled });
}

/** Invalidate everything about groups after a change. */
export function useRefreshGroups() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: groupKeys.all });
}

/** "Join" on a public group: resolves to 'active' or 'requested'. */
export function useJoinPublicGroup() {
  const refresh = useRefreshGroups();
  return useMutation({
    mutationFn: ({ groupId, interestTagIds }: { groupId: string; interestTagIds?: string[] }) => api.groups.joinPublic(groupId, interestTagIds),
    onSettled: () => refresh(),
  });
}

/** Approve or decline a join request. */
export function useDecideRequest(groupId: string) {
  const refresh = useRefreshGroups();
  return useMutation({
    mutationFn: ({ userId, approve }: { userId: string; approve: boolean }) => api.groups.decideRequest(groupId, userId, approve),
    onSettled: () => refresh(),
  });
}

/** Faces from a member list (owner first), as AvatarStack people. */
export function activeMembers(members: GroupDetail['members'] | MyGroupRow['group']['members']) {
  const order = { owner: 0, admin: 1, member: 2 } as const;
  return members
    .filter((m) => m.status === 'active' && m.profile)
    .sort((a, b) => order[a.role] - order[b.role])
    .map((m) => m.profile as Person);
}

/** `faces` from the discover and invite RPCs (jsonb). */
export function parseFaces(faces: unknown): Face[] {
  return Array.isArray(faces) ? (faces as Face[]).filter((f) => f && typeof f.id === 'string') : [];
}

// ---------------------------------------------------------------------------
// Inside a group (Phase 8b): For you, Suggestions, Chat, Members.
// ---------------------------------------------------------------------------

export type GroupPick = Awaited<ReturnType<typeof api.groups.picks>>[number];
export type Suggestion = Awaited<ReturnType<typeof api.groups.suggestions>>[number];
export type Poll = Awaited<ReturnType<typeof api.groups.polls>>[number];
export type GroupMember = GroupDetail['members'][number];
export type OpenVote = Awaited<ReturnType<typeof api.groups.openVotes>>[number];

export const insideKeys = {
  picks: (id: string) => ['groups', 'picks', id] as const,
  suggestions: (id: string) => ['groups', 'suggestions', id] as const,
  conversation: (id: string) => ['groups', 'conversation', id] as const,
  polls: (id: string) => ['groups', 'polls', id] as const,
  phones: (id: string) => ['groups', 'phones', id] as const,
  lists: (id: string) => ['groups', 'lists', id] as const,
  people: ['groups', 'people'] as const,
};

/** "Picked for <group>": listings that fit the group, best first. */
export function useGroupPicks(groupId: string | undefined, enabled = true) {
  return useQuery({ queryKey: insideKeys.picks(groupId ?? ''), queryFn: () => api.groups.picks(groupId as string, 10), enabled: Boolean(groupId) && enabled });
}

export function useSuggestions(groupId: string | undefined, enabled = true) {
  return useQuery({ queryKey: insideKeys.suggestions(groupId ?? ''), queryFn: () => api.groups.suggestions(groupId as string), enabled: Boolean(groupId) && enabled });
}

/** "I'm in" / "Not for me" / take back, shown at once. */
export function useVote(groupId: string) {
  const queryClient = useQueryClient();
  const me = useSession()?.user.id;
  const key = insideKeys.suggestions(groupId);
  return useMutation({
    mutationFn: ({ suggestionId, vote }: { suggestionId: string; vote: 'yes' | 'no' | null }) => api.groups.vote(suggestionId, vote),
    onMutate: async ({ suggestionId, vote }) => {
      await queryClient.cancelQueries({ queryKey: key });
      const before = queryClient.getQueryData<Suggestion[]>(key);
      if (me) {
        queryClient.setQueryData<Suggestion[]>(key, (old) =>
          old?.map((s) =>
            s.id !== suggestionId
              ? s
              : { ...s, votes: [...s.votes.filter((v) => v.user_id !== me), ...(vote ? [{ user_id: me, vote, created_at: new Date().toISOString() }] : [])] },
          ),
        );
      }
      return { before };
    },
    onError: (_e, _v, ctx) => queryClient.setQueryData(key, ctx?.before),
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}

/** Decide (going ahead) or drop a suggestion. */
export function useDecideSuggestion(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ suggestionId, status }: { suggestionId: string; status: 'decided' | 'dropped' }) => api.groups.decideSuggestion(suggestionId, status),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: insideKeys.suggestions(groupId) });
      void queryClient.invalidateQueries({ queryKey: insideKeys.picks(groupId) });
    },
  });
}

/** "Suggest to a group": refreshes that group's suggestions, picks and chat. */
export function useSuggest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: api.groups.suggest,
    onSettled: (_d, _e, form) => {
      void queryClient.invalidateQueries({ queryKey: insideKeys.suggestions(form.groupId) });
      void queryClient.invalidateQueries({ queryKey: insideKeys.picks(form.groupId) });
      void queryClient.invalidateQueries({ queryKey: ['chat', 'messages'] });
    },
  });
}

export function useGroupConversation(groupId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: insideKeys.conversation(groupId ?? ''),
    queryFn: () => api.groups.conversationId(groupId as string),
    enabled: Boolean(groupId) && enabled,
    staleTime: Infinity,
  });
}

/** Chat votes in this conversation, by id. */
export function usePolls(groupId: string, pollIds: string[]) {
  const sorted = [...pollIds].sort();
  return useQuery({
    queryKey: [...insideKeys.polls(groupId), sorted.join(',')],
    queryFn: () => api.groups.polls(sorted),
    enabled: sorted.length > 0,
    placeholderData: (prev) => prev,
  });
}

export function useVotePoll(groupId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ pollId, optionIndex }: { pollId: string; optionIndex: number | null }) => api.groups.votePoll(pollId, optionIndex),
    onSettled: () => queryClient.invalidateQueries({ queryKey: insideKeys.polls(groupId) }),
  });
}

/** Phone numbers, only when the group shows them. */
export function useMemberPhones(groupId: string | undefined, enabled: boolean) {
  return useQuery({ queryKey: insideKeys.phones(groupId ?? ''), queryFn: () => api.groups.memberPhones(groupId as string), enabled: Boolean(groupId) && enabled });
}

/** Bucket lists shared with the group. */
export function useSharedLists(groupId: string | undefined, enabled = true) {
  return useQuery({ queryKey: insideKeys.lists(groupId ?? ''), queryFn: () => api.groups.sharedLists(groupId as string), enabled: Boolean(groupId) && enabled });
}

/** People I share a group with ("Invite to edit"). */
export function useMyGroupPeople(enabled = true) {
  return useQuery({ queryKey: insideKeys.people, queryFn: () => api.groups.myPeople(), enabled });
}

/** My membership, whether I can manage the group, and the active members (owner, admins, then by join date). */
export function useMembership(group: GroupDetail | undefined) {
  const me = useSession()?.user.id;
  const mine = group?.members.find((m) => m.user_id === me);
  const order = { owner: 0, admin: 1, member: 2 } as const;
  const active = (group?.members ?? [])
    .filter((m) => m.status === 'active' && m.profile)
    .sort((a, b) => order[a.role] - order[b.role] || (a.joined_at ?? '').localeCompare(b.joined_at ?? ''));
  return {
    me,
    mine,
    isMember: mine?.status === 'active',
    isAdmin: mine?.status === 'active' && (mine.role === 'owner' || mine.role === 'admin'),
    isOwner: mine?.status === 'active' && mine.role === 'owner',
    active,
  };
}

/** Open suggestions across my groups (Groups home "Voting now"). */
export function useOpenVotes(groupIds: string[]) {
  const ids = [...groupIds].sort();
  return useQuery({ queryKey: ['groups', 'open-votes', ids.join(',')], queryFn: () => api.groups.openVotes(ids), enabled: ids.length > 0, placeholderData: (prev) => prev });
}
