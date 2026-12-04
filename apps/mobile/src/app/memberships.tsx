import { formatDate, formatPrice, v2Account as A, v2Colors, v2Kept as K, v2Opacity, v2Space } from '@moment/shared';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/ui';
import { BackButton, EmptyState, PageTitle, Pill, V2Text, type PillVariant } from '@/components/v2';
import { useSession } from '@/features/auth/use-session';
import { profileKeys } from '@/features/profile/queries';
import { api } from '@/lib/api';

type Membership = Awaited<ReturnType<typeof api.account.memberships.listMine>>[number];

const STATUS: Record<Membership['status'], { label: string; variant: PillVariant }> = {
  active: { label: 'Active', variant: 'lime' },
  past_due: { label: 'Payment due', variant: 'orangeSoft' },
  cancelled: { label: 'Cancelled', variant: 'bg' },
  expired: { label: 'Expired', variant: 'bg' },
};

const INTERVAL: Record<Membership['plan']['interval'], string> = { month: 'month', year: 'year', one_time: '' };

function useMyMemberships() {
  const userId = useSession()?.user.id;
  return useQuery({
    queryKey: profileKeys.memberships(userId),
    queryFn: () => api.account.memberships.listMine(),
    enabled: Boolean(userId),
  });
}

/** "1 of 2 sessions left this month"; without the plan's total, "3 sessions left". */
function sessionsLine(m: Membership): string | null {
  if (m.sessions_remaining === null) return null;
  const plan = m.plan as Membership['plan'] & { included_sessions?: number | null };
  const left = m.sessions_remaining;
  const period = INTERVAL[m.plan.interval] ? ` this ${INTERVAL[m.plan.interval]}` : '';
  if (plan.included_sessions) return `${left} of ${plan.included_sessions} sessions left${period}`;
  return `${left} ${left === 1 ? 'session' : 'sessions'} left${period}`;
}

function periodLine(m: Membership): string | null {
  if (!m.current_period_end) return null;
  const date = formatDate(m.current_period_end, { style: 'medium' });
  if (m.status === 'expired' || m.status === 'cancelled') return `Ended ${date}`;
  return m.cancel_at_period_end || m.plan.interval === 'one_time' ? `Ends ${date}` : `Renews ${date}`;
}

/** Membership (kept screen, no frame; v2 restyle): the user's plans with sessions left and renewal date. */
export default function MembershipsScreen() {
  const insets = useSafeAreaInsets();
  const session = useSession();
  const list = useMyMemberships();

  let body;
  if (session === null) body = <EmptyState title="Sign in to see your memberships" body="Monthly plans from spas, salons and studios show here." />;
  else if (list.isPending) body = <ActivityIndicator color={v2Colors.dark} />;
  else if (list.isError)
    body = <EmptyState title="Couldn’t load your memberships" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void list.refetch() }} />;
  else if (list.data.length === 0)
    body = (
      <EmptyState
        title="No memberships yet"
        body="Spas, salons and studios offer monthly plans with sessions included. Find one near you."
        action={{ label: 'Browse places', onPress: () => router.navigate('/home') }}
      />
    );
  else body = list.data.map((m) => <MembershipCard key={m.id} membership={m} />);

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: insets.bottom + v2Space.screenBottom }}
        refreshControl={<RefreshControl refreshing={list.isRefetching} onRefresh={() => void list.refetch()} tintColor={v2Colors.dark} />}
        showsVerticalScrollIndicator={false}
      >
        <BackButton />
        <PageTitle title="Membership" />
        <View style={styles.content}>{body}</View>
      </ScrollView>
    </View>
  );
}

function MembershipCard({ membership: m }: { membership: Membership }) {
  const status = STATUS[m.status];
  const businessName = m.business?.name ?? 'Moment';
  const logo = api.media.url(m.business?.logo_url ?? null);
  const sessions = sessionsLine(m);
  const period = periodLine(m);
  const slug = m.business?.slug;
  const price = `${formatPrice(m.plan.price_amount, { currency: m.plan.currency })}${INTERVAL[m.plan.interval] ? ` / ${INTERVAL[m.plan.interval]}` : ''}`;

  return (
    <Pressable
      onPress={slug ? () => router.push({ pathname: '/business/[slug]', params: { slug } }) : undefined}
      disabled={!slug}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      accessibilityRole={slug ? 'button' : undefined}
      accessibilityLabel={[m.plan.name, businessName, price, status.label, sessions, period].filter(Boolean).join(', ')}
      accessibilityHint={slug ? `Opens ${businessName}` : undefined}
    >
      <View style={styles.top}>
        <View style={styles.logo}>
          {logo ? <Image source={logo} style={styles.logoImage} contentFit="cover" accessible={false} /> : <Icon name="v2-diamond" size={K.logo / 2} v2Color="dark" />}
        </View>
        <View style={styles.title}>
          <V2Text variant="body16Bold" color="dark" numberOfLines={1}>
            {m.plan.name}
          </V2Text>
          <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
            {`${businessName} · ${price}`}
          </V2Text>
        </View>
        <Pill label={status.label} variant={status.variant} />
      </View>
      {sessions || period ? (
        <View style={styles.facts}>
          {sessions ? (
            <V2Text variant="body14Bold" color="dark">
              {sessions}
            </V2Text>
          ) : null}
          {period ? (
            <V2Text variant="body12Medium" color="muted">
              {period}
            </V2Text>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  pressed: { opacity: v2Opacity.pressed },
  content: { gap: v2Space.stack },
  card: { gap: A.cardGap, padding: A.cardPadding, borderRadius: A.cardRadius, backgroundColor: v2Colors.card },
  top: { flexDirection: 'row', alignItems: 'center', gap: v2Space.rowGap },
  logo: { width: K.logo, height: K.logo, borderRadius: K.logoRadius, overflow: 'hidden', backgroundColor: v2Colors.limeSoft, alignItems: 'center', justifyContent: 'center' },
  logoImage: { width: K.logo, height: K.logo },
  title: { flex: 1, gap: v2Space.lineGap },
  facts: { gap: v2Space.lineGap, paddingHorizontal: A.pillX, paddingVertical: A.pillX, borderRadius: K.logoRadius, backgroundColor: v2Colors.bg },
});
