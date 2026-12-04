import { v2Colors, v2GroupInside, v2Opacity, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { AvatarStack, BackButton, BottomSheet, EmptyState, PageTitle, Pill, ProgressBar, V2Text } from '@/components/v2';
import { itemView, type ItemView } from '@/features/bucket-list/labels';
import { OptionRow } from '@/features/bucket-list/components/option-row';
import { toAvatar } from '@/features/groups/components/people';
import { firstName, suggestionTitle, tally, tallyLine } from '@/features/groups/labels';
import { useDecideSuggestion, useGroup, useMembership, useSuggestions, useVote, type Suggestion } from '@/features/groups/queries';
import { Skeleton } from '@/features/home/components/skeleton';
import { useHideTabBarWhile } from '@/features/navigation/tab-bar-visibility';

const S = v2GroupInside;

type Filter = 'open' | 'decided' | 'mine';

/**
 * Suggestions (1973:3910): what members suggested, with votes. Open first,
 * the one with most yes votes as the "Leading" card, the rest as rows; tap a
 * row to vote or see it. The suggester or an admin marks it decided or drops it.
 */
export default function SuggestionsScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const group = useGroup(id);
  const g = group.data;
  const { me, isAdmin, active } = useMembership(g);
  const suggestions = useSuggestions(id);
  const vote = useVote(id);
  const decide = useDecideSuggestion(id);
  const [filter, setFilter] = useState<Filter>('open');
  const [openId, setOpenId] = useState<string | null>(null);
  useHideTabBarWhile(openId !== null);

  if (!g) return null;
  const memberIds = active.map((m) => m.user_id);
  const all = suggestions.data ?? [];
  const yesCount = (s: Suggestion) => tally(s.votes, memberIds).yes;
  const open = all.filter((s) => s.status === 'open').sort((a, b) => yesCount(b) - yesCount(a) || b.created_at.localeCompare(a.created_at));
  const decided = all.filter((s) => s.status === 'decided');
  const minePicks = all.filter((s) => s.suggested_by === me && s.status !== 'dropped');
  const shown = filter === 'open' ? open : filter === 'decided' ? decided : minePicks;
  const selected = all.find((s) => s.id === openId) ?? null;

  const myVote = (s: Suggestion) => s.votes.find((v) => v.user_id === me)?.vote ?? null;
  const cast = (s: Suggestion, v: 'yes' | 'no') =>
    vote.mutate({ suggestionId: s.id, vote: myVote(s) === v ? null : v }, { onError: () => showToast('Couldn’t save your vote. Please try again.') });
  const close = (s: Suggestion, status: 'decided' | 'dropped') => {
    setOpenId(null);
    decide.mutate(
      { suggestionId: s.id, status },
      {
        onSuccess: () => showToast(status === 'decided' ? `${suggestionTitle(s)} is on. Start a plan to book it together.` : `Dropped ${suggestionTitle(s)}`),
        onError: () => showToast('Couldn’t update it. Please try again.'),
      },
    );
  };

  const chips: { value: Filter; label: string }[] = [
    { value: 'open', label: `Open (${open.length})` },
    { value: 'decided', label: 'Decided' },
    { value: 'mine', label: 'Mine' },
  ];

  let body;
  if (suggestions.isPending) {
    body = [0, 1].map((i) => <Skeleton key={i} width="100%" height={i === 0 ? S.leadPhoto + S.leadPadding * 10 : S.rowPhoto + S.rowPadding * 2} radius={S.leadRadius} />);
  } else if (suggestions.isError) {
    body = <EmptyState title="Couldn’t load suggestions" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void suggestions.refetch() }} />;
  } else if (shown.length === 0) {
    body = (
      <EmptyState
        title={filter === 'decided' ? 'Nothing decided yet' : filter === 'mine' ? 'You haven’t suggested anything' : 'No open suggestions'}
        body="Suggest a place, pro or trip from For you, or tap the heart on any page and pick Suggest to a group."
        action={{ label: 'See picks for the group', onPress: () => router.navigate({ pathname: '/group/[id]', params: { id: g.id } }) }}
      />
    );
  } else {
    body = shown.map((s, i) =>
      filter === 'open' && i === 0 ? (
        <LeadCard key={s.id} s={s} memberIds={memberIds} mine={myVote(s)} onVote={(v) => cast(s, v)} onPress={() => setOpenId(s.id)} />
      ) : (
        <SuggestionRow key={s.id} s={s} memberIds={memberIds} onPress={() => setOpenId(s.id)} />
      ),
    );
  }

  const view = selected ? itemView(selected) : null;
  const canDecide = selected ? selected.suggested_by === me || isAdmin : false;

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: v2Space.screenBottom }}
        refreshControl={<RefreshControl refreshing={suggestions.isRefetching} onRefresh={() => void suggestions.refetch()} />}
      >
        <BackButton />
        <PageTitle title="Suggestions" subtitle={`${g.name} · vote on what’s next`} />
        <View style={styles.content}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chips}>
            {chips.map((c) => {
              const on = c.value === filter;
              return (
                <Pressable
                  key={c.value}
                  onPress={() => setFilter(c.value)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: on }}
                  style={({ pressed }) => [styles.chip, on && styles.chipOn, pressed && styles.pressed]}
                >
                  <V2Text variant="body14Bold" color={on ? 'lime' : 'dark'}>
                    {c.label}
                  </V2Text>
                </Pressable>
              );
            })}
          </ScrollView>
          {body}
        </View>
      </ScrollView>

      <BottomSheet visible={selected !== null} onRequestClose={() => setOpenId(null)} title={selected ? suggestionTitle(selected) : undefined} subtitle={selected ? metaLine(selected, view) : undefined}>
        {selected ? (
          <>
            {selected.note ? (
              <V2Text variant="body14Medium" color="muted">
                {`${firstName(selected.suggester?.display_name)}: “${selected.note}”`}
              </V2Text>
            ) : null}
            <V2Text variant="body14Bold" color="dark">
              {tallyLine(tally(selected.votes, memberIds))}
            </V2Text>
            {selected.status === 'open' ? (
              <VoteButtons mine={myVote(selected)} onVote={(v) => cast(selected, v)} />
            ) : (
              <Pill label={selected.status === 'decided' ? 'Decided' : 'Dropped'} variant={selected.status === 'decided' ? 'lime' : 'bg'} />
            )}
            {view ? (
              <OptionRow
                icon="v2-search"
                title="See details"
                subtitle={view.subtitle}
                onPress={() => {
                  setOpenId(null);
                  view.open();
                }}
              />
            ) : null}
            {selected.listing && selected.status !== 'dropped' ? (
              <OptionRow
                icon="v2-calendar"
                title="Start a plan"
                subtitle={selected.status === 'decided' ? 'Pick dates, book together, split the cost' : 'Plan it with dates and who’s coming'}
                onPress={() => {
                  setOpenId(null);
                  router.push({ pathname: '/group/[id]/plan-new', params: { id: selected.group_id, suggestionId: selected.id } });
                }}
              />
            ) : null}
            {canDecide && selected.status === 'open' ? (
              <>
                <OptionRow icon="v2-calendar" title="Mark as decided" subtitle="The group is going with it" onPress={() => close(selected, 'decided')} />
                <OptionRow icon="v2-trash" title="Drop suggestion" subtitle="Votes are kept, it leaves the list" onPress={() => close(selected, 'dropped')} destructive />
              </>
            ) : null}
          </>
        ) : null}
      </BottomSheet>
    </View>
  );
}

/** "Ali Khan · local guide · Rs 28,000 pp". */
function metaLine(s: Suggestion, view: ItemView | null) {
  return [view?.subtitle, view?.price].filter(Boolean).join(' · ') || (s.business ? s.business.name : '');
}

/** "I'm in" and "Not for me" (1973:3964). The one I picked stays filled. */
function VoteButtons({ mine, onVote }: { mine: string | null; onVote: (v: 'yes' | 'no') => void }) {
  return (
    <View style={styles.buttons}>
      <Pressable
        onPress={() => onVote('yes')}
        accessibilityRole="button"
        accessibilityLabel={mine === 'yes' ? 'You’re in. Tap to take back your vote' : 'I’m in'}
        style={({ pressed }) => [styles.voteButton, styles.yesButton, pressed && styles.pressed]}
      >
        <V2Text variant="body16Bold" color="lime">
          {mine === 'yes' ? '✓ I’m in' : 'I’m in'}
        </V2Text>
      </Pressable>
      <Pressable
        onPress={() => onVote('no')}
        accessibilityRole="button"
        accessibilityLabel={mine === 'no' ? 'You said not for me. Tap to take back your vote' : 'Not for me'}
        style={({ pressed }) => [styles.voteButton, styles.noButton, mine === 'no' && styles.noOn, pressed && styles.pressed]}
      >
        <V2Text variant="body16Bold" color={mine === 'no' ? 'textOnDark' : 'dark'}>
          {mine === 'no' ? '✓ Not for me' : 'Not for me'}
        </V2Text>
      </Pressable>
    </View>
  );
}

/** Leading suggestion (1973:3932): photo with "Leading", the note, title, meta, yes votes with faces, progress and the vote keys. */
function LeadCard({ s, memberIds, mine, onVote, onPress }: { s: Suggestion; memberIds: string[]; mine: string | null; onVote: (v: 'yes' | 'no') => void; onPress: () => void }) {
  const view = itemView(s);
  const t = tally(s.votes, memberIds);
  const suggester = s.suggester;
  return (
    <View style={styles.lead}>
      <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${suggestionTitle(s)}, ${t.yes} of ${t.total} voted yes`} style={({ pressed }) => pressed && styles.pressed}>
        <View style={styles.leadPhoto}>
          {view?.image ? <Image source={view.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
          {t.yes > 0 ? <Pill label="Leading" variant="lime" style={styles.leadPill} /> : null}
        </View>
      </Pressable>
      <View style={styles.leadBody}>
        {suggester ? (
          <View style={styles.noteRow}>
            <AvatarStack people={[toAvatar(suggester)]} size="md" on="card" />
            <V2Text variant="body12Medium" color="muted" numberOfLines={2} style={styles.flex}>
              {s.note ? `${firstName(suggester.display_name)}: “${s.note}”` : `${firstName(suggester.display_name)} suggested this`}
            </V2Text>
          </View>
        ) : null}
        <View style={styles.lines}>
          <V2Text variant="body16Bold" color="dark" numberOfLines={1}>
            {suggestionTitle(s)}
          </V2Text>
          <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
            {metaLine(s, view)}
          </V2Text>
        </View>
        <View style={styles.noteRow}>
          <V2Text variant="body12Bold" color="dark">
            {`${t.yes} of ${t.total} voted yes`}
          </V2Text>
          <YesFaces s={s} memberIds={memberIds} />
        </View>
        <ProgressBar value={t.total ? t.yes / t.total : 0} accessibilityLabel={`${t.yes} of ${t.total} voted yes`} />
        <VoteButtons mine={mine} onVote={onVote} />
      </View>
    </View>
  );
}

function YesFaces({ s, memberIds }: { s: Suggestion; memberIds: string[] }) {
  const group = useGroup(s.group_id).data;
  const yes = new Set(s.votes.filter((v) => v.vote === 'yes' && memberIds.includes(v.user_id)).map((v) => v.user_id));
  const people = (group?.members ?? []).filter((m) => yes.has(m.user_id) && m.profile).map((m) => toAvatar(m.profile as NonNullable<typeof m.profile>));
  return people.length ? <AvatarStack people={people} max={4} size="sm" on="card" /> : null;
}

/** Compact suggestion (1973:3990): 72pt photo, title, "Hamza suggested · Rs 2,500 pp", "1 yes · 2 no · 1 waiting". */
function SuggestionRow({ s, memberIds, onPress }: { s: Suggestion; memberIds: string[]; onPress: () => void }) {
  const view = itemView(s);
  const t = tally(s.votes, memberIds);
  const by = s.suggester ? `${firstName(s.suggester.display_name)} suggested` : 'Suggested';
  const status = s.status === 'decided' ? 'Decided' : s.status === 'dropped' ? 'Dropped' : tallyLine(t);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${suggestionTitle(s)}, ${by}, ${status}`} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.rowPhoto}>{view?.image ? <Image source={view.image} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}</View>
      <View style={[styles.flex, styles.rowLines]}>
        <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
          {suggestionTitle(s)}
        </V2Text>
        <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
          {[by, view?.price].filter(Boolean).join(' · ')}
        </V2Text>
        <V2Text variant="body12Bold" color="muted" numberOfLines={1}>
          {status}
        </V2Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  flex: { flex: 1 },
  pressed: { opacity: v2Opacity.pressed },
  content: { gap: S.pageGap },
  bleed: { marginHorizontal: -v2Space.screenX },
  chips: { gap: S.chipGap, paddingHorizontal: v2Space.screenX },
  chip: { paddingHorizontal: S.filterX, paddingVertical: S.filterY, borderRadius: S.filterRadius, backgroundColor: v2Colors.card },
  chipOn: { backgroundColor: v2Colors.dark },
  lead: { borderRadius: S.leadRadius, overflow: 'hidden', backgroundColor: v2Colors.card },
  leadPhoto: { height: S.leadPhoto, backgroundColor: v2Colors.bg },
  leadPill: { position: 'absolute', top: S.pickPillInset, left: S.pickPillInset },
  leadBody: { padding: S.leadPadding, gap: S.leadGap },
  noteRow: { flexDirection: 'row', alignItems: 'center', gap: S.chipGap },
  lines: { gap: S.rowLineGap },
  buttons: { flexDirection: 'row', gap: S.leadGap },
  voteButton: {
    flex: 1,
    height: S.voteButton,
    borderRadius: S.voteButtonRadius,
    alignItems: 'center',
    justifyContent: 'center',
  },
  yesButton: { backgroundColor: v2Colors.dark },
  noButton: {
    backgroundColor: v2Colors.card,
    borderWidth: S.divider,
    borderColor: v2Colors.outlineBorder,
  },
  noOn: { backgroundColor: v2Colors.darkRaised, borderColor: v2Colors.darkRaised },
  row: { flexDirection: 'row', alignItems: 'center', gap: S.rowGap, padding: S.rowPadding, borderRadius: S.rowRadius, backgroundColor: v2Colors.card },
  rowPhoto: { width: S.rowPhoto, height: S.rowPhoto, borderRadius: S.rowPhotoRadius, overflow: 'hidden', backgroundColor: v2Colors.bg },
  rowLines: { gap: S.rowLineGap },
});
