import { v2Colors, v2Groups, v2Radii, v2Space, withAlpha } from '@moment/shared';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { AvatarStack, BackButton, BottomSheet, Button, EmptyState, Pill, V2Text } from '@/components/v2';
import { useLoginSheetForGuests } from '@/features/auth/guest-gate';
import { useSession } from '@/features/auth/use-session';
import { coverSource, toAvatar } from '@/features/groups/components/people';
import { inviteLink, memberCount, typeLabel } from '@/features/groups/labels';
import { activeMembers, useGroup, useJoinRequests, useRefreshGroups } from '@/features/groups/queries';
import { Skeleton } from '@/features/home/components/skeleton';
import { api } from '@/lib/api';

const G = v2Groups;
const SCRIM_COLORS = G.heroScrim.alphas.map((a) => withAlpha(v2Colors.dark, a)) as [string, string, ...string[]];
const SCRIM_LOCATIONS = [...G.heroScrim.locations] as [number, number, ...number[]];

/**
 * Group (placeholder until Phase 8b builds For you, Suggestions, Plans, Chat
 * and Members). Shows the cover, type and members, with Invite, Join requests
 * for admins of public groups, and Leave. The old group page (likes, Group
 * Match, recommendations) and Group Settings were removed for v2.
 */
export default function GroupScreen() {
  const insets = useSafeAreaInsets();
  useLoginSheetForGuests('join');
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useSession()?.user.id;
  const group = useGroup(id);
  const refresh = useRefreshGroups();
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  const g = group.data;
  const mine = g?.members.find((m) => m.user_id === me);
  const isAdmin = mine?.status === 'active' && (mine.role === 'owner' || mine.role === 'admin');
  const requests = useJoinRequests(id, Boolean(isAdmin && g?.visibility === 'public'));

  if (!g) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX }]}>
        <BackButton />
        <View style={styles.state}>
          {group.isError ? (
            <EmptyState title="Couldn’t open this group" body="It may have been deleted, or you’re not a member." action={{ label: 'Go to Groups', onPress: () => router.replace('/groups') }} />
          ) : (
            <Skeleton width="100%" height={G.placeholderCover} radius={v2Radii.photo} />
          )}
        </View>
      </View>
    );
  }

  const people = activeMembers(g.members);
  const cover = coverSource(g.cover_url);

  const invite = () =>
    void Share.share({ message: `Join ${g.name} on Moment: ${inviteLink(g.invite_code)}\nInvite code: ${g.invite_code}` }).catch(() => undefined);

  const leave = async () => {
    setLeaving(true);
    try {
      await api.groups.setMyStatus(g.id, 'left');
      await refresh();
      setLeaveOpen(false);
      router.replace('/groups');
      showToast(`You left ${g.name}`);
    } catch {
      setLeaving(false);
      showToast('Couldn’t leave the group. Please try again.');
    }
  };

  const waiting = requests.data?.length ?? 0;

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: insets.bottom + v2Space.screenBottom }}>
        <View style={[styles.cover, { height: insets.top + G.placeholderCover }]}>
          {cover ? <Image source={cover} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
          <LinearGradient colors={SCRIM_COLORS} locations={SCRIM_LOCATIONS} style={StyleSheet.absoluteFill} pointerEvents="none" />
          <BackButton style={[styles.back, { top: insets.top + v2Space.headerTop }]} />
          <View style={styles.coverText}>
            <View style={styles.pills}>
              <Pill label={typeLabel(g.type)} variant="lime" />
              <Pill label={`${g.visibility === 'private' ? 'Private' : 'Public'} · ${memberCount(people.length)}`} variant="card" />
            </View>
            <V2Text variant="h2" color="textOnDark" numberOfLines={2} accessibilityRole="header">
              {g.name}
            </V2Text>
            <AvatarStack people={people.map(toAvatar)} max={4} size="md" on="dark" />
          </View>
        </View>
        <View style={styles.content}>
          {g.description ? (
            <V2Text variant="body14Medium" color="muted">
              {g.description}
            </V2Text>
          ) : null}
          <View style={styles.note}>
            <V2Text variant="body14Bold" color="dark">
              Group home is coming next
            </V2Text>
            <V2Text variant="body12Medium" color="dark">
              Suggestions, plans, votes and chat for {g.name} will live here.
            </V2Text>
          </View>
          {mine?.status === 'invited' ? (
            <Button label="See your invite" onPress={() => router.replace({ pathname: '/group/join/[token]', params: { token: g.invite_code } })} />
          ) : (
            <Button label="Invite people" onPress={invite} />
          )}
          {isAdmin && g.visibility === 'public' ? (
            <Button
              label={waiting ? `Join requests (${waiting})` : 'Join requests'}
              variant="white"
              onPress={() => router.push({ pathname: '/group/[id]/requests', params: { id: g.id } })}
            />
          ) : null}
          {mine?.status === 'active' && mine.role !== 'owner' ? <Button label="Leave group" variant="danger" onPress={() => setLeaveOpen(true)} /> : null}
        </View>
      </ScrollView>
      <BottomSheet
        visible={leaveOpen}
        onRequestClose={() => setLeaveOpen(false)}
        title={`Leave ${g.name}?`}
        subtitle="You can join again with an invite."
        footer={
          <View style={styles.sheetButtons}>
            <Button label="Leave group" variant="orange" onPress={() => void leave()} loading={leaving} disabled={leaving} />
            <Button label="Stay" variant="grey" onPress={() => setLeaveOpen(false)} />
          </View>
        }
      >
        {null}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  state: { flex: 1, justifyContent: 'center' },
  cover: { backgroundColor: v2Colors.darkRaised },
  back: { position: 'absolute', left: v2Space.screenX },
  coverText: { position: 'absolute', left: v2Space.screenX, right: v2Space.screenX, bottom: G.heroInset, gap: G.heroTextGap },
  pills: { flexDirection: 'row', gap: G.heroPillGap },
  content: { padding: v2Space.screenX, gap: G.formGap },
  note: { gap: v2Space.photoTextGap, padding: G.notePadding, borderRadius: G.noteRadius, backgroundColor: v2Colors.limeSoft },
  sheetButtons: { gap: G.emptyButtonsGap },
});
