import { formatPrice, v2Colors, v2MenuExtras as X, v2Opacity, v2Space } from '@moment/shared';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { BackButton, EmptyState, PageTitle, Pill, SegmentedControl, V2Text } from '@/components/v2';
import { useSession } from '@/features/auth/use-session';
import { markOffersSeen } from '@/features/offers/seen';
import { profileKeys, useAppSettings, useOffers, useSavedCoupons } from '@/features/profile/queries';
import { InvitePanel, useInviteLine } from '@/features/referrals/components/invite-panel';
import { api } from '@/lib/api';

type Coupon = Awaited<ReturnType<typeof api.catalog.listPublicCoupons>>[number];
type Tab = 'coupons' | 'referrals';

const TABS = [
  { value: 'coupons', label: 'Coupons' },
  { value: 'referrals', label: 'Referrals' },
] as const;

const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' });

/** "Min spend Rs 3,000 · ends 15 Feb" or "Up to Rs 5,000 · ends 28 Feb". */
function couponLine(c: Coupon): string {
  const parts: string[] = [];
  if (c.min_subtotal_amount) parts.push(`Min spend ${formatPrice(c.min_subtotal_amount, { currency: c.currency ?? undefined })}`);
  else if (c.max_discount_amount) parts.push(`Up to ${formatPrice(c.max_discount_amount, { currency: c.currency ?? undefined })}`);
  if (c.ends_at) parts.push(`ends ${DATE.format(new Date(c.ends_at))}`);
  return parts.length ? parts.join(' · ') : (c.description ?? `Use code ${c.code}`);
}

/**
 * Offers (2015:2738): Coupons (the first-booking offer from config, then public
 * coupons with Apply, saved for checkout) and Referrals (the invite panel).
 */
export default function OffersScreen() {
  const insets = useSafeAreaInsets();
  const session = useSession();
  const userId = session?.user.id;
  const client = useQueryClient();
  const settings = useAppSettings();
  const offers = useOffers();
  const saved = useSavedCoupons();
  const inviteLine = useInviteLine();
  const [tab, setTab] = useState<Tab>('coupons');
  const savedIds = new Set((saved.data ?? []).map((s) => s.coupon_id));
  const pct = settings.data?.firstBookingDiscountPct;

  useEffect(() => {
    if (offers.data) void markOffersSeen(offers.data.map((c) => c.id));
  }, [offers.data]);

  const toggle = useMutation({
    mutationFn: ({ id, apply }: { id: string; apply: boolean }) => (apply ? api.account.savedCoupons.save(id) : api.account.savedCoupons.remove(id)),
    onSuccess: (_, { apply }) => showToast(apply ? 'Coupon applied. We’ll add it at checkout.' : 'Coupon removed'),
    onError: () => showToast('Couldn’t update the coupon. Try again.'),
    onSettled: () => client.invalidateQueries({ queryKey: profileKeys.savedCoupons(userId) }),
  });

  let coupons;
  if (session === null) coupons = <EmptyState title="Sign in to see your coupons" body="Coupons from shops and pros show here." />;
  else if (session === undefined || offers.isPending) coupons = <ActivityIndicator color={v2Colors.dark} />;
  else if (offers.isError)
    coupons = <EmptyState title="Couldn’t load coupons" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void offers.refetch() }} />;
  else if (offers.data.length === 0) coupons = <EmptyState title="No coupons right now" body="Check back soon for deals from shops and pros." />;
  else
    coupons = offers.data.map((c) => {
      const applied = savedIds.has(c.id);
      const pending = toggle.isPending && toggle.variables.id === c.id;
      return (
        <CouponCard
          key={c.id}
          coupon={c}
          applied={pending ? toggle.variables.apply : applied}
          disabled={pending || saved.isPending}
          onPress={() => toggle.mutate({ id: c.id, apply: !applied })}
        />
      );
    });

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: insets.bottom + v2Space.screenBottom }}
        refreshControl={
          <RefreshControl refreshing={offers.isRefetching} onRefresh={() => void Promise.all([offers.refetch(), saved.refetch()])} tintColor={v2Colors.dark} />
        }
        showsVerticalScrollIndicator={false}
      >
        <BackButton />
        <PageTitle title="Offers" />
        <View style={styles.content}>
          <SegmentedControl options={TABS} value={tab} onChange={setTab} tone="dark" />
          {tab === 'coupons' ? (
            <>
              {pct ? (
                <View style={styles.hero}>
                  <Pill label="New here" variant="dark" />
                  <V2Text variant="h3" color="dark">
                    {`Up to ${pct}% off your first booking`}
                  </V2Text>
                  <V2Text variant="body12Medium" color="dark">
                    Valid on shops and solo pros.
                  </V2Text>
                  <Pressable
                    onPress={() => router.navigate('/home')}
                    accessibilityRole="button"
                    style={({ pressed }) => [styles.heroKey, pressed && styles.pressed]}
                  >
                    <V2Text variant="body14Bold" color="lime">
                      Book now
                    </V2Text>
                  </Pressable>
                </View>
              ) : null}
              {coupons}
            </>
          ) : (
            <>
              <V2Text variant="body14Medium" color="muted">
                {inviteLine}
              </V2Text>
              <InvitePanel />
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function CouponCard({ coupon, applied, disabled, onPress }: { coupon: Coupon; applied: boolean; disabled: boolean; onPress: () => void }) {
  return (
    <View style={styles.coupon}>
      <View style={styles.code}>
        <V2Text variant="body12Bold" color="dark" numberOfLines={1}>
          {coupon.code}
        </V2Text>
      </View>
      <View style={styles.text}>
        <V2Text variant="body14Bold" color="dark" numberOfLines={2}>
          {coupon.title}
        </V2Text>
        <V2Text variant="body12Medium" color="muted" numberOfLines={2}>
          {couponLine(coupon)}
        </V2Text>
      </View>
      <Pressable
        onPress={onPress}
        disabled={disabled}
        style={({ pressed }) => [styles.key, { backgroundColor: applied ? v2Colors.dark : v2Colors.limeSoft }, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={applied ? `${coupon.title}, applied. Remove` : `Apply ${coupon.title}`}
        accessibilityState={{ selected: applied, disabled }}
      >
        <V2Text variant="body12Bold" color={applied ? 'lime' : 'dark'}>
          {applied ? 'Applied' : 'Apply'}
        </V2Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  pressed: { opacity: v2Opacity.pressed },
  content: { gap: v2Space.stack },
  hero: { gap: X.heroGap, padding: X.heroPadding, borderRadius: X.heroRadius, backgroundColor: v2Colors.lime },
  heroKey: { alignSelf: 'flex-start', paddingHorizontal: X.heroKeyX, paddingVertical: X.heroKeyY, borderRadius: X.heroKeyRadius, backgroundColor: v2Colors.dark },
  coupon: { flexDirection: 'row', alignItems: 'center', gap: X.couponGap, padding: X.couponPadding, borderRadius: X.couponRadius, backgroundColor: v2Colors.card },
  code: { padding: X.codePadding, borderRadius: X.codeRadius, borderWidth: X.codeBorder, borderStyle: 'dashed', borderColor: v2Colors.dark },
  text: { flex: 1, gap: v2Space.lineGap },
  key: { paddingHorizontal: X.keyX, paddingVertical: X.keyY, borderRadius: X.keyRadius },
});
