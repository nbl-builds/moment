import { v2Colors, v2GroupInside, v2Opacity, v2Space } from '@moment/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { showToast } from '@/components/toast';
import { BottomSheet, Button, V2Text } from '@/components/v2';
import { OptionRow } from '@/features/bucket-list/components/option-row';
import { itemView, placesText } from '@/features/bucket-list/labels';
import { GroupCover } from '@/features/groups/components/group-cover';
import { InterestPicker } from '@/features/groups/components/interest-picker';
import { PickCard } from '@/features/groups/components/pick-card';
import { firstName, suggestionTitle } from '@/features/groups/labels';
import { shareInvite } from '@/features/groups/share';
import {
  useGroup,
  useGroupPicks,
  useInterestTags,
  useMembership,
  useRefreshGroups,
  useSharedLists,
  useSuggestions,
  type GroupPick,
  type Suggestion,
} from '@/features/groups/queries';
import { useSuggestSheet } from '@/features/groups/suggest-sheet';
import { Skeleton } from '@/features/home/components/skeleton';
import { useHideTabBarWhile } from '@/features/navigation/tab-bar-visibility';
import { api } from '@/lib/api';

const S = v2GroupInside;

type Sheet = 'more' | 'interests' | null;

/**
 * For you (1972:3873): the group cover, the vote waiting on me, the group's
 * vibe (group and member interests; Edit sets mine), "Picked for <group>"
 * (type, interests and members' quiz badges) with Suggest, and bucket lists
 * shared with the group.
 */
export default function ForYouScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const group = useGroup(id);
  const g = group.data;
  const { me, mine, active } = useMembership(g);
  const picks = useGroupPicks(id);
  const suggestions = useSuggestions(id);
  const tags = useInterestTags();
  const lists = useSharedLists(id);
  const refresh = useRefreshGroups();
  const { openSuggest } = useSuggestSheet();
  const [sheet, setSheet] = useState<Sheet>(null);
  useHideTabBarWhile(sheet !== null);

  if (!g) return null;
  const people = active.map((m) => m.profile).filter((p): p is NonNullable<typeof p> => Boolean(p));
  const memberIds = active.map((m) => m.user_id);

  // The vote waiting on me: the newest open suggestion I haven't voted on, else the newest open one.
  const open = (suggestions.data ?? []).filter((s) => s.status === 'open');
  const vote = open.find((s) => !s.votes.some((v) => v.user_id === me)) ?? open[0] ?? null;

  const vibeIds = new Set([...(g.interest_tag_ids ?? []), ...active.flatMap((m) => m.interest_tag_ids ?? [])]);
  const vibe = (tags.data ?? []).filter((t) => vibeIds.has(t.id));
  const badges = [...new Set(active.map((m) => m.profile?.badge?.name).filter((b): b is string => Boolean(b)))];

  const suggest = (p: GroupPick) => {
    const view = itemView({ id: p.listing.id, listing: p.listing, business: null });
    if (!view) return;
    openSuggest({ target: { kind: 'listing', id: p.listing.id }, preview: { name: view.title, subtitle: [view.subtitle, view.price].filter(Boolean).join(' · '), image: view.image }, groupId: g.id });
  };

  const onRefresh = () => void Promise.all([refresh(), picks.refetch(), suggestions.refetch(), lists.refetch()]);

  let pickBody;
  if (picks.isPending) {
    pickBody = (
      <View style={styles.row}>
        <Skeleton width={S.pickWidth} height={S.pickPhoto + S.pickPadding * 4} radius={S.pickRadius} />
        <Skeleton width={S.pickWidth} height={S.pickPhoto + S.pickPadding * 4} radius={S.pickRadius} />
      </View>
    );
  } else if (picks.isError) {
    pickBody = (
      <Pressable onPress={() => void picks.refetch()} accessibilityRole="button" style={styles.note}>
        <V2Text variant="body14Medium" color="muted">
          Couldn’t load picks. Tap to try again.
        </V2Text>
      </Pressable>
    );
  } else if (!picks.data?.length) {
    pickBody = (
      <View style={styles.note}>
        <V2Text variant="body14Medium" color="muted">
          Add your interests and we’ll pick places that fit everyone.
        </V2Text>
      </View>
    );
  } else {
    pickBody = (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.picks}>
        {picks.data.map((p) => {
          const view = itemView({ id: p.listing.id, listing: p.listing, business: null });
          return view ? <PickCard key={p.listing.id} item={view} fits={p.fits} members={p.members} onSuggest={() => suggest(p)} /> : null;
        })}
      </ScrollView>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: v2Space.screenBottom }}
        refreshControl={<RefreshControl refreshing={group.isRefetching} onRefresh={onRefresh} tintColor={v2Colors.textOnDark} />}
      >
        <GroupCover group={g} people={people} onMore={() => setSheet('more')} onInvite={() => shareInvite(g)} />
        <View style={styles.sheet}>
          {vote ? <VoteCard suggestion={vote} me={me} memberIds={memberIds} onVote={() => router.navigate({ pathname: '/group/[id]/suggestions', params: { id: g.id } })} /> : null}

          <View style={styles.block}>
            <View style={styles.titleRow}>
              <V2Text variant="body18Bold" color="dark" accessibilityRole="header">
                Your group’s vibe
              </V2Text>
              <Pressable onPress={() => setSheet('interests')} hitSlop={8} accessibilityRole="button" accessibilityLabel="Edit your interests">
                <V2Text variant="body14Bold" color="muted">
                  Edit
                </V2Text>
              </Pressable>
            </View>
            <View style={styles.chips}>
              {vibe.map((t) => (
                <View key={t.id} style={styles.chip}>
                  <V2Text variant="body14SemiBold" color="dark">
                    {t.name}
                  </V2Text>
                </View>
              ))}
              {badges.map((b) => (
                <View key={b} style={[styles.chip, styles.badgeChip]}>
                  <V2Text variant="body14SemiBold" color="dark">
                    {b}
                  </V2Text>
                </View>
              ))}
              {vibe.length === 0 && badges.length === 0 ? (
                <Pressable onPress={() => setSheet('interests')} accessibilityRole="button" style={styles.chip}>
                  <V2Text variant="body14SemiBold" color="muted">
                    + Add your interests
                  </V2Text>
                </Pressable>
              ) : null}
            </View>
            {/* Group personality (1983:3881): the group's type from everyone's quiz badge. */}
            <Pressable
              onPress={() => router.navigate({ pathname: '/group/[id]/personality', params: { id: g.id } })}
              hitSlop={8}
              accessibilityRole="button"
            >
              <V2Text variant="body14Bold" color="dark">
                See your group’s type ›
              </V2Text>
            </Pressable>
          </View>

          <View style={styles.picksBlock}>
            <View style={styles.titleRow}>
              <V2Text variant="body18Bold" color="dark" accessibilityRole="header" numberOfLines={1} style={styles.flex}>
                {`Picked for ${g.name}`}
              </V2Text>
              {(picks.data?.length ?? 0) > 2 ? (
                <Pressable onPress={() => router.push({ pathname: '/group/[id]/picks', params: { id: g.id } })} hitSlop={8} accessibilityRole="button">
                  <V2Text variant="body14Bold" color="muted">
                    See all
                  </V2Text>
                </Pressable>
              ) : null}
            </View>
            {pickBody}
          </View>

          {lists.data?.length ? (
            <View style={styles.picksBlock}>
              <V2Text variant="body18Bold" color="dark" accessibilityRole="header">
                Shared lists
              </V2Text>
              {lists.data.map((l) => {
                const owner = active.find((m) => m.user_id === l.user_id)?.profile?.display_name;
                return (
                  <Pressable
                    key={l.id}
                    onPress={() => router.push({ pathname: '/bucket-list/[id]', params: { id: l.id } })}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.listRow, pressed && styles.pressed]}
                  >
                    <View style={styles.flex}>
                      <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
                        {l.name}
                      </V2Text>
                      <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
                        {[l.user_id === me ? 'Yours' : owner ? `${firstName(owner)}’s` : null, placesText(l.count[0]?.count ?? 0)].filter(Boolean).join(' · ')}
                      </V2Text>
                    </View>
                    <V2Text variant="body16Bold" color="muted">
                      ›
                    </V2Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </View>
      </ScrollView>

      <BottomSheet visible={sheet === 'more'} onRequestClose={() => setSheet(null)} title={g.name}>
        <OptionRow icon="v2-share" title="Invite people" subtitle={`Code ${g.invite_code}`} onPress={() => { setSheet(null); shareInvite(g); }} />
        <OptionRow icon="v2-idea" title="Suggestions" subtitle="Vote on what's next" onPress={() => { setSheet(null); router.navigate({ pathname: '/group/[id]/suggestions', params: { id: g.id } }); }} />
        <OptionRow icon="v2-users" title="Members and settings" subtitle="Roles, privacy, leave" onPress={() => { setSheet(null); router.navigate({ pathname: '/group/[id]/members', params: { id: g.id } }); }} />
      </BottomSheet>

      <InterestsSheet
        visible={sheet === 'interests'}
        groupId={g.id}
        initial={mine?.interest_tag_ids ?? []}
        onClose={() => setSheet(null)}
        onSaved={() => {
          setSheet(null);
          void refresh();
          showToast('Your interests are saved');
        }}
      />
    </View>
  );
}

/** Active vote card (1972:3888): dark, orange dot, "Vote open: <title>", who voted, lime "Vote". */
function VoteCard({ suggestion, me, memberIds, onVote }: { suggestion: Suggestion; me: string | undefined; memberIds: string[]; onVote: () => void }) {
  const voted = suggestion.votes.filter((v) => memberIds.includes(v.user_id));
  const iVoted = voted.some((v) => v.user_id === me);
  const others = voted.filter((v) => v.user_id !== me).length;
  const line = iVoted
    ? `You voted · ${voted.length} of ${memberIds.length} in`
    : others
      ? `${others} ${others === 1 ? 'member has' : 'members have'} voted · you haven’t yet`
      : 'Nobody has voted yet · be the first';
  const title = `Vote open: ${suggestionTitle(suggestion)}`;
  return (
    <View style={styles.voteCard} accessible accessibilityLabel={`${title}. ${line}`}>
      <View style={styles.dot} />
      <View style={styles.flex}>
        <V2Text variant="body15Bold" color="textOnDark" numberOfLines={1}>
          {title}
        </V2Text>
        <V2Text variant="body12Medium" color="mutedOnDark" numberOfLines={1}>
          {line}
        </V2Text>
      </View>
      <Pressable onPress={onVote} accessibilityRole="button" accessibilityLabel="Vote" style={({ pressed }) => [styles.voteKey, pressed && styles.pressed]}>
        <V2Text variant="body14Bold" color="dark">
          Vote
        </V2Text>
      </Pressable>
    </View>
  );
}

/** "Your group's vibe" > Edit: my interests in this group. */
function InterestsSheet({ visible, groupId, initial, onClose, onSaved }: { visible: boolean; groupId: string; initial: string[]; onClose: () => void; onSaved: () => void }) {
  const tags = useInterestTags();
  const [selected, setSelected] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setSelected(initial);
  }
  const save = async () => {
    setSaving(true);
    try {
      await api.groups.setMyInterests(groupId, selected);
      onSaved();
    } catch {
      showToast('Couldn’t save your interests. Please try again.');
    } finally {
      setSaving(false);
    }
  };
  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      title="Your interests"
      subtitle="Picks for the group fit what members like."
      footer={<Button label="Save" onPress={() => void save()} loading={saving} disabled={saving} />}
    >
      <InterestPicker tags={tags.data ?? []} selected={selected} onToggle={(t) => setSelected((s) => (s.includes(t) ? s.filter((x) => x !== t) : [...s, t]))} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  flex: { flex: 1 },
  pressed: { opacity: v2Opacity.pressed },
  sheet: {
    marginTop: -S.sheetOverlap,
    paddingHorizontal: S.sheetX,
    paddingTop: S.sheetY,
    gap: S.sheetGap,
    borderTopLeftRadius: S.sheetRadius,
    borderTopRightRadius: S.sheetRadius,
    backgroundColor: v2Colors.bg,
  },
  voteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.voteCardGap,
    paddingHorizontal: S.voteCardX,
    paddingVertical: S.voteCardY,
    borderRadius: S.voteCardRadius,
    backgroundColor: v2Colors.dark,
  },
  dot: { width: S.voteDot, height: S.voteDot, borderRadius: S.voteDot / 2, backgroundColor: v2Colors.orange },
  voteKey: { paddingHorizontal: S.keyX, paddingVertical: S.keyY, borderRadius: S.voteRadius, backgroundColor: v2Colors.lime },
  block: { gap: S.vibeGap },
  picksBlock: { gap: S.sectionGap },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: S.sectionGap },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: S.chipGap },
  chip: { paddingHorizontal: S.chipX, paddingVertical: S.chipY, borderRadius: S.chipRadius, backgroundColor: v2Colors.card },
  badgeChip: { backgroundColor: v2Colors.limeSoft },
  bleed: { marginHorizontal: -S.sheetX },
  picks: { gap: S.pickGap, paddingHorizontal: S.sheetX },
  row: { flexDirection: 'row', gap: S.pickGap },
  note: { padding: S.pickPadding, borderRadius: S.pickRadius, backgroundColor: v2Colors.card },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.rowGap,
    padding: S.rowPadding,
    borderRadius: S.rowRadius,
    backgroundColor: v2Colors.card,
  },
});
