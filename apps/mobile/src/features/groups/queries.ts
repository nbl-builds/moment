import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/features/auth/use-session';
import { api } from '@/lib/api';

export type MyGroupRow = Awaited<ReturnType<typeof api.groups.listMine>>[number];
export type GroupDetail = Awaited<ReturnType<typeof api.groups.get>>;
export type Person = { id: string; display_name: string; avatar_url: string | null };

export const groupKeys = {
  all: ['groups'] as const,
  mine: (userId: string | undefined) => ['groups', 'mine', userId] as const,
  detail: (id: string) => ['groups', 'detail', id] as const,
  recs: (id: string) => ['groups', 'recs', id] as const,
};

export function useMyGroups() {
  const userId = useSession()?.user.id;
  return useQuery({ queryKey: groupKeys.mine(userId), queryFn: () => api.groups.listMine(), enabled: Boolean(userId) });
}

export function useGroup(id: string | undefined) {
  const userId = useSession()?.user.id;
  return useQuery({ queryKey: [...groupKeys.detail(id ?? ''), userId], queryFn: () => api.groups.get(id as string), enabled: Boolean(id && userId) });
}



export function useGroupRecommendations(id: string | undefined) {
  return useQuery({ queryKey: groupKeys.recs(id ?? ''), queryFn: () => api.groups.recommendations(id as string, 10), enabled: Boolean(id) });
}

/** Active members (owner first), as avatars. */
export function activeMembers(members: GroupDetail['members'] | MyGroupRow['group']['members']) {
  const order = { owner: 0, admin: 1, member: 2 } as const;
  return members
    .filter((m) => m.status === 'active' && m.profile)
    .sort((a, b) => order[a.role] - order[b.role])
    .map((m) => m.profile as Person);
}

/** Invalidate everything about groups after a change. */
export function useRefreshGroups() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: groupKeys.all });
}

