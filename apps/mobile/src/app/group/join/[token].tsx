import { v2Colors, v2Groups, v2Opacity, v2Radii, v2Sizes, v2Space, withAlpha } from '@moment/shared';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { Icon } from '@/components/ui';
import { AvatarStack, BackButton, Button, EmptyState, Pill, V2Text } from '@/components/v2';
import { useLoginSheet } from '@/features/auth/login-sheet-provider';
import { useSession } from '@/features/auth/use-session';
import { InterestPicker } from '@/features/groups/components/interest-picker';
import { coverSource, toAvatar } from '@/features/groups/components/people';
import { toastJoinError } from '@/features/groups/errors';
import { memberCount, typeLabel } from '@/features/groups/labels';
import { parseFaces, useInterestTags, useInvitePreview, useRefreshGroups } from '@/features/groups/queries';
import { Skeleton } from '@/features/home/components/skeleton';
import { api } from '@/lib/api';

const G = v2Groups;
const SCRIM_COLORS = G.inviteScrim.alphas.map((a) => withAlpha(v2Colors.dark, a)) as [string, string, ...string[]];
const SCRIM_LOCATIONS = [...G.inviteScrim.locations] as [number, number, ...number[]];
const MAX_INTERESTS = 10;

/**
 * Join from invite (1979:4248), opened by moment://group/join/<token>, an
 * invited group on the Groups tab, or "Join with invite code". The cover with
 * who invited you, then "What are you into?" so the group's picks fit
 * everyone. An invite lets you straight in; verified-only groups still need
 * a verified identity. "Planning now" comes with plans in 8b.
 */
export default function JoinFromInviteScreen() {
  const insets = useSafeAreaInsets();
  const { token } = useLocalSearchParams<{ token: string }>();
  const session = useSession();
  const { openLoginSheet } = useLoginSheet();
  const preview = useInvitePreview(token);
  const tags = useInterestTags();
  const refresh = useRefreshGroups();
  const [picked, setPicked] = useState<string[]>([]);
  const [joining, setJoining] = useState(false);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/groups'));
  const g = preview.data;

  const toggle = (id: string) =>
    setPicked((list) => {
      if (list.includes(id)) return list.filter((x) => x !== id);
      if (list.length >= MAX_INTERESTS) {
        showToast(`Pick up to ${MAX_INTERESTS}`);
        return list;
      }
      return [...list, id];
    });

  const join = async () => {
    if (!g || !token) return;
    setJoining(true);
    try {
      const groupId = await api.groups.joinByInvite(token, picked);
      await refresh();
      router.replace({ pathname: '/group/[id]', params: { id: groupId } });
    } catch (e) {
      toastJoinError(e);
      setJoining(false);
    }
  };

  if (session === null || session === undefined || preview.isPending || preview.isError || !g) {
    let state;
    if (session === null) {
      state = <EmptyState title="Log in to join this group" body="Your friends are waiting. Log in or sign up to see the group and join." action={{ label: 'Log in', onPress: () => openLoginSheet({ reason: 'join' }) }} />;
    } else if (session === undefined || preview.isPending) {
      state = (
        <View style={styles.loading}>
          <Skeleton width="100%" height={G.heroHeight} radius={v2Radii.photo} />
          <Skeleton width="100%" height={G.tileSkeleton} radius={G.optionRadius} />
        </View>
      );
    } else if (preview.isError) {
      state = <EmptyState title="Couldn’t open the invite" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void preview.refetch() }} />;
    } else {
      state = <EmptyState title="This invite isn’t valid any more" body="Ask your friend to send a new link." action={{ label: 'Go to Groups', onPress: () => router.replace('/groups') }} />;
    }
    return (
      <View style={[styles.screen, { paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX }]}>
        <BackButton onPress={close} />
        <View style={styles.stateBody}>{state}</View>
      </View>
    );
  }

  const cover = coverSource(g.cover_url);
  const people = parseFaces(g.faces).map(toAvatar);
  const member = g.my_status === 'active';
  const sheetTop = insets.top + G.inviteSheetTop;
  const inviter = g.inviter_name?.split(' ')[0] ?? 'A friend';

  return (
    <View style={styles.screen}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll} bounces={false}>
        <View style={[styles.cover, { height: sheetTop + G.inviteSheetRadius }]}>
          {cover ? <Image source={cover} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
          <LinearGradient colors={SCRIM_COLORS} locations={SCRIM_LOCATIONS} style={StyleSheet.absoluteFill} pointerEvents="none" />
          <View style={[styles.block, { top: insets.top + G.inviteBlockTop }]}>
            {people.length ? <AvatarStack people={people} max={3} size="xl" on="dark" /> : null}
            <V2Text variant="body14Medium" color="mutedOnDark" align="center">
              {inviter} invited you to
            </V2Text>
            <V2Text variant="h2" color="textOnDark" align="center" numberOfLines={2} accessibilityRole="header">
              {g.name}
            </V2Text>
            <View style={styles.pills}>
              <Pill label={typeLabel(g.type)} variant="lime" />
              <Pill label={`${g.visibility === 'private' ? 'Private' : 'Public'} · ${memberCount(g.member_count)}`} variant="card" />
            </View>
          </View>
        </View>
        <Pressable
          onPress={close}
          accessibilityRole="button"
          accessibilityLabel="Close"
          style={({ pressed }) => [styles.close, { top: insets.top + v2Space.headerTop }, pressed && styles.pressed]}
        >
          <Icon name="v2-plus" size={v2Sizes.fieldIcon} v2Color="dark" style={styles.cross} />
        </Pressable>
        <View style={[styles.sheet, { marginTop: -G.inviteSheetRadius }]}>
          {member ? (
            <V2Text variant="body14Medium" color="muted">
              You’re already in this group.
            </V2Text>
          ) : (
            <>
              <View style={styles.lines}>
                <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
                  What are you into?
                </V2Text>
                <V2Text variant="body12Medium" color="muted">
                  Your picks shape what you see in this group.
                </V2Text>
              </View>
              {tags.data ? <InterestPicker tags={tags.data} selected={picked} onToggle={toggle} showSections={false} /> : null}
            </>
          )}
        </View>
      </ScrollView>
      <View style={[styles.actions, { paddingBottom: Math.max(insets.bottom, v2Space.stack) }]}>
        {member ? (
          <Button label="Open group" onPress={() => router.replace({ pathname: '/group/[id]', params: { id: g.id } })} />
        ) : (
          <>
            <Button label={`Join ${g.name}`} onPress={() => void join()} loading={joining} disabled={joining} />
            <Pressable onPress={close} hitSlop={8} accessibilityRole="button" style={styles.notNow}>
              <V2Text variant="body14Bold" color="muted">
                Not now
              </V2Text>
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  scroll: { flexGrow: 1 },
  stateBody: { flex: 1, justifyContent: 'center' },
  loading: { gap: v2Space.stack },
  cover: { backgroundColor: v2Colors.darkRaised },
  block: { position: 'absolute', left: v2Space.screenX, right: v2Space.screenX, alignItems: 'center', gap: G.inviteGap },
  pills: { flexDirection: 'row', gap: G.heroPillGap },
  close: {
    position: 'absolute',
    left: v2Space.screenX,
    width: v2Sizes.backButton,
    height: v2Sizes.backButton,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cross: { transform: [{ rotate: '45deg' }] },
  pressed: { opacity: v2Opacity.pressed },
  sheet: {
    flexGrow: 1,
    gap: G.inviteSheetGap,
    paddingHorizontal: G.inviteSheetX,
    paddingTop: G.inviteSheetY,
    paddingBottom: v2Sizes.stickyBarSpace + v2Sizes.button,
    borderTopLeftRadius: G.inviteSheetRadius,
    borderTopRightRadius: G.inviteSheetRadius,
    backgroundColor: v2Colors.bg,
  },
  lines: { gap: v2Space.photoTextGap },
  actions: { position: 'absolute', left: 0, right: 0, bottom: 0, gap: G.inviteActionsGap, paddingHorizontal: v2Space.screenX, paddingTop: v2Space.stack, backgroundColor: v2Colors.bg },
  notNow: { alignSelf: 'center', paddingVertical: G.inviteActionsGap },
});
