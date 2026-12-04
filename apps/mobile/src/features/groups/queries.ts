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
