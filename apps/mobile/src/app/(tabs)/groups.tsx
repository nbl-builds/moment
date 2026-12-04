import { toLocalDate, v2Colors, v2Groups, v2Opacity, v2Radii, v2Space } from '@moment/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, EmptyState, SegmentedControl, V2Text } from '@/components/v2';
import { useGuestGate } from '@/features/auth/guest-gate';
import { useSession } from '@/features/auth/use-session';
import { BookingsEmptyArt } from '@/features/bookings/components/empty-art';
import { ComingUpCard } from '@/features/groups/components/coming-up-card';
import { GroupRow } from '@/features/groups/components/group-row';
import { JoinCodeSheet } from '@/features/groups/components/join-code-sheet';
import { coverSource, toAvatar } from '@/features/groups/components/people';
import { PublicTile } from '@/features/groups/components/public-tile';
import { inDaysLabel, memberCount, typeLabel, votingActivity } from '@/features/groups/labels';
import { activeMembers, useDiscoverGroups, useMyGroups, useOpenVotes, type MyGroupRow, type OpenVote } from '@/features/groups/queries';
import { useUserPlace } from '@/features/home/use-user-place';
import { groupPlanActivity, optionPhoto, PLAN_KIND_META } from '@/features/plans/labels';
import { useActivePlans, type ActivePlan } from '@/features/plans/queries';
import { Skeleton } from '@/features/home/components/skeleton';
import { TripsSegment } from '@/features/trips/components/trips-segment';

const G = v2Groups;
const NEW_USER_PHOTOS = [
  require('../../../assets/images/groups/new-left.jpg'),
  require('../../../assets/images/groups/new-center.jpg'),
  require('../../../assets/images/groups/new-right.jpg'),
] as const;

type Segment = 'mine' | 'trips';
const SEGMENTS = [
  { value: 'mine', label: 'My Groups' },
  { value: 'trips', label: 'Group Trips' },
] as const;

/** Rows shown before "See all". */
const LIST_PREVIEW = 5;

/**
 * Groups tab (1969:3843, New user 1979:4316). My Groups leads with the group
 * whose dates come up next, then every group you're in or invited to. Without
 * groups (and for guests) it shows the "Plan things together" card and
 * popular public groups. Group Trips (1977:4327) lists hosted trips with seats.
 */
export default function GroupsTab() {
  const insets = useSafeAreaInsets();
  const session = useSession();
  const { requireAccount } = useGuestGate();
  const mine = useMyGroups();
  const { place } = useUserPlace();
  const [segment, setSegment] = useState<Segment>('mine');
  const [showAll, setShowAll] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [now, setNow] = useState(() => Date.now());

  const groups = mine.data ?? [];
  const hasGroups = groups.length > 0;
  const newUser = session === null || (mine.isSuccess && !hasGroups);
  const popular = useDiscoverGroups({ city: place.city, limit: 10 }, segment === 'mine' && newUser);
  const activeIds = groups.filter((r) => r.status === 'active').map((r) => r.group.id);
  const openVotes = useOpenVotes(activeIds);
  const plans = useActivePlans(activeIds);
  const plansOf = (groupId: string) => (plans.data ?? []).filter((p) => p.group_id === groupId);

  const refresh = () => {
    setNow(Date.now());
    void mine.refetch();
    void openVotes.refetch();
    void plans.refetch();
    if (newUser) void popular.refetch();
  };
  const create = () => requireAccount('join', () => router.push('/group/new'));
  const joinWithCode = () => requireAccount('join', () => setCodeOpen(true));
  const openGroup = (row: MyGroupRow) =>
    row.status === 'invited'
      ? router.push({ pathname: '/group/join/[token]', params: { token: row.group.invite_code } })
      : row.group.trip_slot_id
        ? router.push({ pathname: '/trip-group/[id]', params: { id: row.group.id } })
        : router.push({ pathname: '/group/[id]', params: { id: row.group.id } });

  // Coming up: the soonest plan with dates, else the active group whose start date is soonest, today or later.
  const today = toLocalDate(now);
  const nextPlan = (plans.data ?? [])
    .filter((p) => p.start_date && p.start_date >= today)
    .sort((a, b) => (a.start_date ?? '').localeCompare(b.start_date ?? ''))[0];
  const nextPlanGroup = nextPlan ? groups.find((r) => r.group.id === nextPlan.group_id) : undefined;
  const next = groups
    .filter((r) => r.status === 'active' && r.group.start_date && r.group.start_date >= today)
    .sort((a, b) => (a.group.start_date ?? '').localeCompare(b.group.start_date ?? ''))[0];

  let body;
  if (segment === 'trips') {
    body = <TripsSegment city={place.city} now={now} />;
  } else if (session === undefined || (session && mine.isPending)) {
    body = (
      <View style={styles.content}>
        <Skeleton width="100%" height={G.heroHeight} radius={v2Radii.photo} />
        {[0, 1].map((i) => (
          <Skeleton key={i} width="100%" height={G.rowPhoto + G.rowPadding * 2} radius={G.rowRadius} />
        ))}
      </View>
    );
  } else if (session && mine.isError) {
    body = <EmptyState title="Couldn’t load your groups" body="Check your connection and try again." action={{ label: 'Try again', onPress: refresh }} />;
  } else if (newUser) {
    const tiles = popular.data ?? [];
    body = (
      <View style={styles.sections}>
        <View style={styles.emptyCard}>
          <BookingsEmptyArt photos={NEW_USER_PHOTOS} />
          <V2Text variant="h3" color="dark" align="center" accessibilityRole="header">
            Plan things together
          </V2Text>
          <V2Text variant="body14Medium" color="muted" align="center">
            Make a group with friends or family. Suggest ideas, vote, book and split the cost in one place.
          </V2Text>
          <View style={styles.emptyButtons}>
            <Button label="Create a group" onPress={create} />
            <Pressable
              onPress={joinWithCode}
              accessibilityRole="button"
              style={({ pressed }) => [styles.outline, pressed && styles.pressed]}
            >
              <V2Text variant="body16Bold" color="dark">
                Join with invite code
              </V2Text>
            </Pressable>
          </View>
        </View>
        {tiles.length > 0 || popular.isPending ? (
          <View style={styles.section}>
            <SectionHeader title="Popular public groups" variant="body16Bold" onSeeAll={() => router.push('/group/discover')} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.tiles}>
              {popular.isPending
                ? [0, 1].map((i) => <Skeleton key={i} width={G.tileWidth} height={G.tileSkeleton} radius={G.tileRadius} />)
                : tiles.map((g) => (
                    <PublicTile
                      key={g.id}
                      name={g.name}
                      members={g.member_count}
                      cover={coverSource(g.cover_url)}
                      onPress={() => router.push({ pathname: '/group/discover', params: { q: g.name } })}
                    />
                  ))}
            </ScrollView>
          </View>
        ) : null}
      </View>
    );
  } else {
    const shown = showAll ? groups : groups.slice(0, LIST_PREVIEW);
    body = (
      <View style={styles.sections}>
        {nextPlan && nextPlanGroup ? (
          <View style={styles.section}>
            <V2Text variant="body18Bold" color="dark" accessibilityRole="header">
              Coming up
            </V2Text>
            <ComingUpPlan
              plan={nextPlan}
              row={nextPlanGroup}
              now={now}
              onPress={() => router.push({ pathname: '/group/[id]/plans/[planId]', params: { id: nextPlan.group_id, planId: nextPlan.id } })}
            />
          </View>
        ) : next ? (
          <View style={styles.section}>
            <V2Text variant="body18Bold" color="dark" accessibilityRole="header">
              Coming up
            </V2Text>
            <ComingUp row={next} now={now} paid={groupPlanActivity(plansOf(next.group.id))?.paid ?? null} onPress={() => openGroup(next)} />
          </View>
        ) : null}
        <View style={styles.section}>
          <SectionHeader
            title="Your groups"
            variant="body18Bold"
            onSeeAll={groups.length > LIST_PREVIEW ? () => setShowAll((v) => !v) : undefined}
            seeAllLabel={showAll ? 'Show less' : 'See all'}
          />
          <View style={styles.rows}>
            {shown.map((r) => (
              <MyGroup key={r.group.id} row={r} votes={(openVotes.data ?? []).filter((v) => v.group_id === r.group.id)} plans={plansOf(r.group.id)} onPress={() => openGroup(r)} />
            ))}
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + G.headerTop, paddingBottom: v2Space.screenBottom, paddingHorizontal: v2Space.screenX }}
        refreshControl={<RefreshControl refreshing={mine.isRefetching || popular.isRefetching} onRefresh={refresh} />}
      >
        <View style={styles.header}>
          <View style={styles.flex}>
            <V2Text variant="h2" color="dark" accessibilityRole="header">
              Groups
            </V2Text>
            <V2Text variant="body14Medium" color="muted">
              Plan, vote and split with your people
            </V2Text>
          </View>
          {!newUser ? (
            <Pressable
              onPress={create}
              accessibilityRole="button"
              accessibilityLabel="New group"
              style={({ pressed }) => [styles.newButton, pressed && styles.pressed]}
            >
              <V2Text variant="h3" color="lime">
                +
              </V2Text>
            </Pressable>
          ) : null}
        </View>
        <SegmentedControl options={SEGMENTS} value={segment} onChange={setSegment} style={styles.tabs} />
        {body}
      </ScrollView>
      <JoinCodeSheet
        visible={codeOpen}
        onClose={() => setCodeOpen(false)}
        onCode={(token) => {
          setCodeOpen(false);
          router.push({ pathname: '/group/join/[token]', params: { token } });
        }}
      />
    </View>
  );
}

function SectionHeader({
  title,
  variant,
  onSeeAll,
  seeAllLabel = 'See all',
}: {
  title: string;
  variant: 'body16Bold' | 'body18Bold';
  onSeeAll?: () => void;
  seeAllLabel?: string;
}) {
  return (
    <View style={styles.sectionHeader}>
      <V2Text variant={variant} color="dark" accessibilityRole="header">
        {title}
      </V2Text>
      {onSeeAll ? (
        <Pressable onPress={onSeeAll} hitSlop={10} accessibilityRole="button" accessibilityLabel={`${seeAllLabel}, ${title}`}>
          <V2Text variant="body14Bold" color="muted">
            {seeAllLabel}
          </V2Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Coming up from a plan: "Fairy Meadows trek", "In 8 days", "Trip", "Uni Friends · 4 going", "2 of 4 paid". */
function ComingUpPlan({ plan, row, now, onPress }: { plan: ActivePlan; row: MyGroupRow; now: number; onPress: () => void }) {
  const g = row.group;
  const going = new Set(plan.people.map((x) => x.user_id));
  const people = activeMembers(g.members).filter((m) => going.has(m.id));
  const paid = groupPlanActivity([plan])?.paid;
  const option = plan.options.find((o) => o.id === plan.decided_option_id) ?? plan.options[0];
  return (
    <ComingUpCard
      title={plan.title}
      cover={optionPhoto(option) ?? coverSource(g.cover_url)}
      when={inDaysLabel(plan.start_date as string, now)}
      kind={PLAN_KIND_META[plan.kind].label}
      people={people.map(toAvatar)}
      caption={`${g.name} · ${people.length} going`}
      chip={paid ? `${paid.paid} of ${paid.total} paid` : null}
      onPress={onPress}
    />
  );
}

function ComingUp({ row, now, paid, onPress }: { row: MyGroupRow; now: number; paid: { paid: number; total: number } | null; onPress: () => void }) {
  const g = row.group;
  const people = activeMembers(g.members);
  // Without a dated plan, a trip crew's card is its destination trip.
  const title = g.type === 'trip_crew' && g.destination_city ? `${g.destination_city} trip` : g.name;
  const going = `${people.length} going`;
  return (
    <ComingUpCard
      title={title}
      cover={coverSource(g.cover_url)}
      when={inDaysLabel(g.start_date as string, now)}
      kind={g.type === 'trip_crew' ? 'Group trip' : typeLabel(g.type)}
      people={people.map(toAvatar)}
      caption={title === g.name ? going : `${g.name} · ${going}`}
      chip={paid ? `${paid.paid} of ${paid.total} paid` : null}
      onPress={onPress}
    />
  );
}

function MyGroup({ row, votes, plans, onPress }: { row: MyGroupRow; votes: OpenVote[]; plans: ActivePlan[]; onPress: () => void }) {
  const g = row.group;
  const people = activeMembers(g.members);
  const voting = votingActivity(
    votes.map((v) => ({ title: v.listing?.title ?? v.business?.name ?? 'Suggestion', voters: v.votes.length })),
    people.length,
  );
  // A plan's vote first, then open suggestions, then the plan itself ("1 plan · 2 of 4 paid").
  const planActivity = groupPlanActivity(plans);
  const activity = (planActivity?.pill.label === 'Vote open' ? planActivity : null) ?? voting ?? planActivity ?? { pill: null, line: null };
  const invited = row.status === 'invited';
  const inviter = invited ? g.members.find((m) => m.user_id === row.invited_by)?.profile?.display_name : undefined;
  return (
    <GroupRow
      name={g.name}
      cover={coverSource(g.cover_url)}
      pill={invited ? { label: 'Invited', variant: 'lime' } : g.trip_slot_id ? { label: 'Official', variant: 'lime' } : activity.pill}
      line={invited ? `${inviter ?? 'Someone'} invited you` : g.trip_slot_id ? 'Hosted trip group' : (activity.line ?? g.description)}
      people={people.map(toAvatar)}
      caption={`${typeLabel(g.type)} · ${memberCount(people.length)}`}
      onPress={onPress}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: G.rowGap },
  newButton: {
    width: G.newButton,
    height: G.newButton,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabs: { marginTop: G.headerToTabs, marginBottom: G.tabsToContent },
  content: { gap: G.rowsGap },
  sections: { gap: G.sectionsGap },
  section: { gap: G.sectionGap },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rows: { gap: G.rowsGap },
  emptyCard: {
    alignItems: 'center',
    gap: G.emptyGap,
    paddingHorizontal: G.emptyX,
    paddingVertical: G.emptyY,
    borderRadius: G.emptyRadius,
    backgroundColor: v2Colors.card,
  },
  emptyButtons: { alignSelf: 'stretch', gap: G.emptyButtonsGap },
  outline: {
    height: G.outlineButton,
    borderRadius: v2Radii.button,
    borderWidth: G.outlineBorder,
    borderColor: v2Colors.outlineBorder,
    backgroundColor: v2Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bleed: { marginHorizontal: -v2Space.screenX },
  tiles: { gap: G.tileGap, paddingHorizontal: v2Space.screenX },
  pressed: { opacity: v2Opacity.pressed },
});
