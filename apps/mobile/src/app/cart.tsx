import { formatPrice, v2Bookings, v2Colors, v2Opacity, v2Radii, v2Space } from '@moment/shared';
import { useQueries } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, BottomBar, Card, EmptyState, PageTitle, V2Text, type BottomTab } from '@/components/v2';
import { clock } from '@/features/booking/format';
import { dayMonth } from '@/features/bookings/labels';
import { serviceCart, useServiceCarts, type CartDraft } from '@/features/business/cart';
import { isHomeVisit } from '@/features/business/labels';
import { businessKeys } from '@/features/business/queries';
import { Skeleton } from '@/features/home/components/skeleton';
import { api } from '@/lib/api';

const C = v2Bookings;
const TAB_ROUTE: Record<BottomTab, '/home' | '/bookings' | '/groups' | '/profile'> = { home: '/home', bookings: '/bookings', groups: '/groups', menu: '/profile' };

/**
 * Cart (1995:3492, empty 1995:3591): bookings started but not paid, one card
 * per provider with its services, the chosen time and Checkout. Nothing is
 * held: Checkout checks the time is still free. Newest first.
 */
export default function CartScreen() {
  const insets = useSafeAreaInsets();
  const carts = useServiceCarts();
  const ids = [...carts.keys()].reverse();

  const businesses = useQueries({
    queries: ids.map((id) => ({ queryKey: ['business', id], queryFn: () => api.catalog.getBusiness(id) })),
  });
  const services = useQueries({
    queries: ids.map((id) => ({ queryKey: businessKeys.services(id), queryFn: () => api.catalog.listBusinessServices(id) })),
  });

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.scroll, { paddingTop: insets.top + v2Space.headerTop }]} showsVerticalScrollIndicator={false}>
        <BackButton />
        <PageTitle
          title="Cart"
          subtitle={ids.length ? `${ids.length} booking${ids.length === 1 ? '' : 's'} waiting to be paid` : undefined}
        />
        {ids.length === 0 ? (
          <EmptyState
            art={
              <View style={styles.tick}>
                <V2Text variant="h2" color="dark">
                  ✓
                </V2Text>
              </View>
            }
            title="You’re all caught up"
            body="Services you add but don’t pay for yet will wait here."
            action={{ label: 'Browse services', onPress: () => router.navigate('/home') }}
          />
        ) : (
          <View style={styles.list}>
            {ids.map((id, i) => {
              const biz = businesses[i];
              const all = services[i];
              const draft = carts.get(id);
              if (!draft) return null;
              if (biz?.isError || all?.isError) {
                return (
                  <Card key={id}>
                    <V2Text variant="body14Medium" color="muted">
                      Couldn’t load this cart. Pull down on Bookings or come back in a moment.
                    </V2Text>
                    <RemoveText onPress={() => serviceCart.clear(id)} />
                  </Card>
                );
              }
              if (!biz?.data || !all?.data) return <Skeleton key={id} width="100%" height={C.cartSkeleton} radius={v2Radii.card} />;
              return <CartCard key={id} businessId={id} business={biz.data} services={all.data} draft={draft} />;
            })}
          </View>
        )}
      </ScrollView>
      <BottomBar active="bookings" onSelect={(tab) => router.navigate(TAB_ROUTE[tab])} />
    </View>
  );
}

type Business = Awaited<ReturnType<typeof api.catalog.getBusiness>>;
type Service = Awaited<ReturnType<typeof api.catalog.listBusinessServices>>[number];

function CartCard({ businessId, business: biz, services, draft }: { businessId: string; business: Business; services: Service[]; draft: CartDraft }) {
  const picked = draft.services.map((sid) => services.find((s) => s.id === sid)).filter((s): s is Service => Boolean(s));
  const total = picked.reduce((sum, s) => sum + s.price_amount, 0);
  const solo = biz.provider_type === 'solo_pro';
  const home = picked.some((s) => isHomeVisit(s, s.business));
  const when = draft.visit ? `${dayMonth(draft.visit.startsAt)} · ${clock(draft.visit.startsAt)}` : 'No time picked yet';
  const subtitle = home ? `${when} · at home` : when;
  const logo = api.media.url(biz.logo_url);
  const name = solo ? `${biz.name} · Solo pro` : biz.name;

  const remove = () =>
    Alert.alert('Remove from cart?', `The services you picked at ${biz.name} will be removed.`, [
      { text: 'Keep', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => serviceCart.clear(businessId) },
    ]);
  const checkout = () =>
    router.push({ pathname: '/booking/new', params: { businessId, services: picked.map((s) => s.id).join(',') } });

  return (
    <Card style={styles.card}>
      <View style={styles.head}>
        <Pressable
          onPress={() => router.push({ pathname: '/business/[slug]', params: { slug: biz.slug, tab: 'services' } })}
          accessibilityRole="button"
          accessibilityLabel={`${name}, ${subtitle}`}
          accessibilityHint="Opens the business"
          style={({ pressed }) => [styles.headMain, pressed && styles.pressed]}
        >
          <View style={styles.logo}>{logo ? <Image source={logo} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}</View>
          <View style={styles.flex}>
            <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
              {name}
            </V2Text>
            <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
              {subtitle}
            </V2Text>
          </View>
        </Pressable>
        <Pressable onPress={remove} hitSlop={12} accessibilityRole="button" accessibilityLabel={`Remove ${biz.name} from cart`}>
          <V2Text variant="body14Bold" color="muted">
            ✕
          </V2Text>
        </Pressable>
      </View>
      {picked.length === 0 ? (
        <V2Text variant="body14Medium" color="muted">
          These services aren’t offered any more.
        </V2Text>
      ) : (
        picked.map((s) => (
          <View key={s.id} style={styles.line} accessible accessibilityLabel={`${s.title}, ${formatPrice(s.price_amount)}`}>
            <V2Text variant="body14Medium" color="dark" style={styles.flex} numberOfLines={1}>
              {s.title}
            </V2Text>
            <V2Text variant="body14Medium" color="dark">
              {formatPrice(s.price_amount)}
            </V2Text>
          </View>
        ))
      )}
      <View style={styles.foot}>
        <V2Text variant="body16Bold" color="dark">
          {formatPrice(total)}
        </V2Text>
        <Pressable
          onPress={checkout}
          disabled={picked.length === 0}
          accessibilityRole="button"
          accessibilityLabel={`Checkout ${biz.name}, ${formatPrice(total)}`}
          accessibilityState={{ disabled: picked.length === 0 }}
          style={({ pressed }) => [styles.checkout, picked.length === 0 && styles.disabled, pressed && styles.pressed]}
        >
          <V2Text variant="body14Bold" color="lime">
            Checkout
          </V2Text>
        </Pressable>
      </View>
    </Card>
  );
}

function RemoveText({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={8}>
      <V2Text variant="body14Bold" color="orangeText">
        Remove
      </V2Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  scroll: { paddingHorizontal: v2Space.screenX, paddingBottom: v2Space.screenBottom },
  flex: { flex: 1 },
  list: { gap: v2Space.stack },
  card: { gap: v2Space.cardGap },
  head: { flexDirection: 'row', alignItems: 'center', gap: C.logoGap },
  headMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: C.logoGap },
  logo: { width: C.logo, height: C.logo, borderRadius: C.logoRadius, overflow: 'hidden', backgroundColor: v2Colors.bg },
  line: { flexDirection: 'row', alignItems: 'center', gap: v2Space.stack },
  foot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  checkout: { paddingHorizontal: C.checkoutX, paddingVertical: C.checkoutY, borderRadius: v2Radii.tile, backgroundColor: v2Colors.dark },
  disabled: { opacity: v2Opacity.disabled },
  pressed: { opacity: v2Opacity.pressed },
  tick: {
    width: C.emptyTick,
    height: C.emptyTick,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.limeSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
