import { v2Colors, v2Groups, v2Opacity, v2Radii, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { BackButton, EmptyState, PageTitle, Pill, V2Text } from '@/components/v2';
import { useDecideRequest, useGroup, useJoinRequests, type JoinRequest } from '@/features/groups/queries';
import { Skeleton } from '@/features/home/components/skeleton';
import { api } from '@/lib/api';

const G = v2Groups;

/**
 * Join requests (1979:4407), for admins of public groups: who asked, whether
 * their identity is verified, their quiz badge, trips on Moment and how their
 * interests match the group's. Approve lets them in; Decline removes the
 * request. The Group bar in the frame comes with 8b.
 */
export default function JoinRequestsScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const group = useGroup(id);
  const requests = useJoinRequests(id);
  const decide = useDecideRequest(id ?? '');

  const list = requests.data ?? [];
  const g = group.data;
  const subtitle = g ? `${g.name} · ${g.visibility === 'public' ? 'Public' : 'Private'} · ${list.length} waiting` : undefined;

  const onDecide = (r: JoinRequest, approve: boolean) =>
    decide.mutate(
      { userId: r.user_id, approve },
      {
        onSuccess: () => showToast(approve ? `${r.display_name} joined the group` : `Declined ${r.display_name}`),
        onError: () => showToast('Couldn’t update the request. Please try again.'),
      },
    );

  let body;
  if (requests.isPending) {
    body = [0, 1].map((i) => <Skeleton key={i} width="100%" height={G.tileSkeleton} radius={G.requestRadius} />);
  } else if (requests.isError) {
    body = <EmptyState title="Couldn’t load requests" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void requests.refetch() }} />;
  } else if (list.length === 0) {
    body = <EmptyState title="No one is waiting" body="When people ask to join, you’ll approve them here." />;
  } else {
    body = list.map((r) => (
      <RequestCard
        key={r.user_id}
        request={r}
        busy={decide.isPending && decide.variables?.userId === r.user_id ? (decide.variables.approve ? 'approve' : 'decline') : null}
        onApprove={() => onDecide(r, true)}
        onDecline={() => onDecide(r, false)}
      />
    ));
  }

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingBottom: insets.bottom + v2Space.screenBottom, paddingHorizontal: v2Space.screenX }}
        refreshControl={<RefreshControl refreshing={requests.isRefetching} onRefresh={() => void requests.refetch()} />}
      >
        <BackButton />
        <PageTitle title="Join requests" subtitle={subtitle} />
        <View style={styles.list}>{body}</View>
      </ScrollView>
    </View>
  );
}

function RequestCard({
  request: r,
  busy,
  onApprove,
  onDecline,
}: {
  request: JoinRequest;
  busy: 'approve' | 'decline' | null;
  onApprove: () => void;
  onDecline: () => void;
}) {
  const avatar = api.media.url(r.avatar_url);
  const trips = r.completed_bookings > 0 ? `${r.completed_bookings} ${r.completed_bookings === 1 ? 'trip' : 'trips'} on Moment` : 'New on Moment';
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={styles.avatar}>
          {avatar ? (
            <Image source={{ uri: avatar }} style={styles.fill} contentFit="cover" />
          ) : (
            <V2Text variant="body16Bold" color="dark">
              {r.display_name.charAt(0)}
            </V2Text>
          )}
        </View>
        <View style={styles.who}>
          <V2Text variant="body16Bold" color="dark" numberOfLines={1}>
            {r.display_name}
          </V2Text>
          <View style={styles.pills}>
            {r.verified ? <Pill label="✓ CNIC verified" variant="limeSoft" /> : null}
            {r.badge_name ? <Pill label={r.badge_name} variant="bg" /> : null}
          </View>
        </View>
        {r.match_percent !== null ? <Pill label={`${r.match_percent}% match`} variant="lime" /> : null}
      </View>
      <V2Text variant="body12Medium" color="muted">
        {trips}
      </V2Text>
      <View style={styles.buttons}>
        <Pressable
          onPress={onApprove}
          disabled={busy !== null}
          accessibilityRole="button"
          accessibilityLabel={`Approve ${r.display_name}`}
          style={({ pressed }) => [styles.button, styles.approve, pressed && styles.pressed]}
        >
          {busy === 'approve' ? (
            <ActivityIndicator color={v2Colors.lime} />
          ) : (
            <V2Text variant="body16Bold" color="lime">
              Approve
            </V2Text>
          )}
        </Pressable>
        <Pressable
          onPress={onDecline}
          disabled={busy !== null}
          accessibilityRole="button"
          accessibilityLabel={`Decline ${r.display_name}`}
          style={({ pressed }) => [styles.button, styles.decline, pressed && styles.pressed]}
        >
          {busy === 'decline' ? (
            <ActivityIndicator color={v2Colors.dark} />
          ) : (
            <V2Text variant="body16Bold" color="dark">
              Decline
            </V2Text>
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  list: { gap: v2Space.stack },
  card: { padding: G.requestPadding, gap: G.requestGap, borderRadius: G.requestRadius, backgroundColor: v2Colors.card },
  top: { flexDirection: 'row', alignItems: 'center', gap: G.requestGap },
  avatar: {
    width: G.requestAvatar,
    height: G.requestAvatar,
    borderRadius: v2Radii.round,
    overflow: 'hidden',
    backgroundColor: v2Colors.limeSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fill: { width: '100%', height: '100%' },
  who: { flex: 1, gap: v2Space.photoTextGap },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: G.requestPillGap },
  buttons: { flexDirection: 'row', gap: G.requestButtonsGap },
  button: { flex: 1, height: G.requestButton, borderRadius: G.requestButtonRadius, alignItems: 'center', justifyContent: 'center' },
  approve: { backgroundColor: v2Colors.dark },
  decline: { backgroundColor: v2Colors.card, borderWidth: G.outlineBorder, borderColor: v2Colors.outlineBorder },
  pressed: { opacity: v2Opacity.pressed },
});
