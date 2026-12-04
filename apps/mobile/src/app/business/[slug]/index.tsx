import { formatDistanceKm, formatPrice, v2Colors, v2Listing, v2Opacity, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import { useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ScreenStatusBar } from '@/lib/status-bar';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/ui/icon';
import { BackButton, BottomSheet, Button, EmptyState, FilterChips, HeartCircle, StickyActionBar, TagChip, V2Text, type PillVariant } from '@/components/v2';
import { useGuestGate } from '@/features/auth/guest-gate';
import { useLoginSheet } from '@/features/auth/login-sheet-provider';
import { useBucketSheets } from '@/features/bucket-list/bucket-sheets';
import { useSavedListings } from '@/features/bucket-list/queries';
import { HoursCard, InfoCard, InfoText, LocationCard, TeamRow } from '@/features/business/components/about-cards';
import { Hero } from '@/features/business/components/hero';
import { IdentityCard } from '@/features/business/components/identity-card';
import { PhotoViewer } from '@/features/business/components/photo-viewer';
import { FeaturedPlanCard, PlanRow } from '@/features/business/components/plan-cards';
import { ReviewCard, ReviewSummary, WriteReviewBanner } from '@/features/business/components/review-parts';
import { ServiceRow } from '@/features/business/components/service-row';
import { ShareSheet } from '@/features/business/components/share-sheet';
import { serviceCart, useServiceCart } from '@/features/business/cart';
import {
  bookingsText,
  HOME_VISIT_LABEL,
  hoursRows,
  isHomeVisit,
  isOpenNow,
  languageNames,
  serviceAreaText,
  serviceDuration,
} from '@/features/business/labels';
import {
  useBusiness,
  useBusinessLocation,
  useBusinessPopular,
  useBusinessReviews,
  useBusinessServices,
  useReviewableBookings,
  useReviewStats,
  type Business,
} from '@/features/business/queries';
import { ratingText } from '@/features/discovery/labels';
import { Skeleton } from '@/features/home/components/skeleton';
import { api } from '@/lib/api';
import { trackView } from '@/lib/view-tracking';

const L = v2Listing;

/** Link to a business (opening it in the app is wired later). */
export const businessLink = (slug: string) => `moment://business/${slug}`;

type Tab = 'Popular' | 'Services' | 'Portfolio' | 'Membership' | 'Reviews' | 'About';

/** Opens the address in Apple Maps / Google Maps. */
function openInMaps(business: Business, point: { lat: number; lng: number } | null, address: string) {
  const label = encodeURIComponent(business.name);
  const url = point
    ? Platform.select({
        ios: `http://maps.apple.com/?ll=${point.lat},${point.lng}&q=${label}`,
        default: `geo:${point.lat},${point.lng}?q=${point.lat},${point.lng}(${label})`,
      })
    : Platform.select({ ios: `http://maps.apple.com/?q=${encodeURIComponent(address)}`, default: `geo:0,0?q=${encodeURIComponent(address)}` });
  void Linking.openURL(url);
}

/** "Plot 12, F-7 Markaz, Islamabad" without repeating parts the first line already has. */
function addressText(loc: Business['locations'][number] | undefined): string | null {
  if (!loc) return null;
  const parts: string[] = [];
  for (const p of [loc.address_line1, loc.area, loc.city]) if (p && !parts.some((q) => q.includes(p))) parts.push(p);
  return parts.join(', ') || null;
}

/**
 * Business details (App Design 2 1990:3572) and, for solo pros, the Solo pro
 * profile (1991:3898): one page with a photo hero, an identity card, tabs and
 * a sticky cart bar. Shops (and tour companies) get Popular, Services,
 * Membership, Reviews and About; solo pros get Services, Portfolio, Reviews
 * and About (plus Membership when they sell one).
 */
export default function BusinessScreen() {
  /** `tab=services`: the Cart opens the business on its Services tab, with the saved cart. */
  const { slug, tab: startTab } = useLocalSearchParams<{ slug: string; tab?: string }>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const queryClient = useQueryClient();
  const { requireAccount, signedIn } = useGuestGate();
  const { openLoginSheet } = useLoginSheet();
  const bucket = useBucketSheets();
  const saved = useSavedListings();

  const business = useBusiness(slug);
  const biz = business.data;
  useEffect(() => {
    if (biz?.id) trackView({ businessId: biz.id });
  }, [biz?.id]);
  const location = useBusinessLocation(biz?.id);
  const services = useBusinessServices(biz?.id);
  const popular = useBusinessPopular(biz?.id);
  const cart = useServiceCart(biz?.id);
  const reviewable = useReviewableBookings(biz?.id);
  const reviews = useBusinessReviews(biz?.id, null);
  const stats = useReviewStats(biz?.id);

  const solo = biz?.provider_type === 'solo_pro';
  const [chosenTab, setTab] = useState<Tab | null>(startTab === 'services' ? 'Services' : null);
  const tab: Tab = chosenTab ?? (solo ? 'Services' : 'Popular');
  const [category, setCategory] = useState('all');
  const [viewer, setViewer] = useState<{ photos: string[]; index: number } | null>(null);
  const [sheet, setSheet] = useState<'share' | 'not-eligible' | null>(null);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  /** Where the tabs sit in the scroll view, and how far it is scrolled (for tab switches). */
  const tabsY = useRef(0);
  const scrollY = useRef(0);
  /** The tabs pin under the top buttons once they scroll up to them. */
  const [pinned, setPinned] = useState(false);

  // Back from "Write a review": refresh the reviews, rating and stats.
  const firstFocus = useRef(true);
  const businessId = biz?.id;
  useFocusEffect(
    useCallback(() => {
      if (firstFocus.current) {
        firstFocus.current = false;
        return;
      }
      if (businessId) {
        void queryClient.invalidateQueries({ queryKey: ['business', businessId] });
        void queryClient.invalidateQueries({ queryKey: ['business', slug] });
      }
    }, [businessId, slug, queryClient]),
  );

  // On a tab switch, keep the tabs in view: if scrolled past them, show the new tab from its top.
  const topBar = insets.top + L.topButtonTop + v2Sizes.backButton + L.pinnedTabsGap;
  useEffect(() => {
    if (!chosenTab) return;
    const target = Math.max(0, tabsY.current - topBar);
    if (scrollY.current > target) scrollRef.current?.scrollTo({ y: target, animated: false });
  }, [chosenTab, topBar]);

  const serviceList = useMemo(() => services.data ?? [], [services.data]);
  const categories = useMemo(() => {
    const seen = new Map<string, { label: string; count: number }>();
    for (const s of serviceList) {
      if (!s.category) continue;
      const c = seen.get(s.category.slug);
      seen.set(s.category.slug, { label: s.category.name, count: (c?.count ?? 0) + 1 });
    }
    return [...seen].map(([value, c]) => ({ value, ...c })).sort((a, b) => b.count - a.count);
  }, [serviceList]);

  const photos = useMemo(() => {
    const list = (biz?.photos ?? []).map((p) => p.url);
    const all = solo ? [biz?.cover_url, ...list] : list.length ? list : [biz?.cover_url];
    return [...new Set(all.filter((p): p is string => Boolean(p)))];
  }, [biz, solo]);

  /** Solo pros' recent work: their photos, then their services' photos. */
  const portfolio = useMemo(() => {
    const list = [...(biz?.photos ?? []).map((p) => p.url), ...serviceList.flatMap((s) => s.media.map((m) => m.url))];
    return [...new Set(list)];
  }, [biz?.photos, serviceList]);

  if (business.isPending) return <LoadingPage heroHeight={L.heroHeight + insets.top} />;
  if (business.isError || !biz) {
    return (
      <View style={[styles.screen, styles.errorPage, { paddingTop: insets.top + v2Space.headerTop }]}>
        <BackButton />
        <EmptyState
          title="Couldn’t load this page"
          body="Check your connection and try again."
          action={{ label: 'Try again', onPress: () => void business.refetch() }}
          style={styles.errorCard}
        />
      </View>
    );
  }

  const tabs: Tab[] = solo
    ? ['Services', 'Portfolio', ...(biz.plans.length ? (['Membership'] as const) : []), 'Reviews', 'About']
    : ['Popular', 'Services', 'Membership', 'Reviews', 'About'];
  const primary = biz.locations.find((l) => l.is_primary) ?? biz.locations[0];
  const area = primary?.area ?? null;
  const topCategory = categories[0]?.label ?? popular.data?.find((l) => l.category)?.category?.name ?? null;
  const bookings = (popular.data ?? []).reduce((sum, l) => sum + l.booking_count, 0);
  const serviceById = new Map(serviceList.map((s) => [s.id, s]));
  const inCart = cart.map((id) => serviceById.get(id)).filter((s) => s !== undefined);
  const cartTotal = inCart.reduce((sum, s) => sum + s.price_amount, 0);
  const cartMinutes = inCart.reduce((sum, s) => sum + (s.duration_minutes ?? 0), 0);
  const allHome = inCart.length > 0 && inCart.every((s) => isHomeVisit(s, biz));
  const savedHere = saved.isTargetSaved({ kind: 'business', id: biz.id });

  const subtitle = solo
    ? [biz.tagline ?? topCategory, biz.comes_to_you ? 'Home visits' : area].filter(Boolean).join(' · ')
    : [topCategory ?? biz.tagline, area].filter(Boolean).join(' · ');
  const pills: { label: string; variant: PillVariant }[] = [];
  if (solo) {
    pills.push({ label: biz.is_verified ? 'Solo pro · CNIC verified' : 'Solo pro', variant: 'lime' });
    if (biz.comes_to_you) pills.push({ label: 'Comes to you', variant: 'bg' });
    else if (location.distanceKm !== null) pills.push({ label: formatDistanceKm(location.distanceKm), variant: 'bg' });
  } else {
    if (isOpenNow(biz.hours, biz.timezone)) pills.push({ label: 'Open now', variant: 'limeSoft' });
    if (location.distanceKm !== null) pills.push({ label: formatDistanceKm(location.distanceKm), variant: 'bg' });
  }
  const bookingsLabel = bookingsText(bookings);
  if (bookingsLabel) pills.push({ label: bookingsLabel, variant: 'bg' });

  const toggleCart = (serviceId: string) => serviceCart.toggle(biz.id, serviceId);
  // Guests get "Log in to book"; the cart is kept, so they continue from here after signing in.
  const continueToBooking = () =>
    requireAccount('book', () => router.push({ pathname: '/booking/new', params: { businessId: biz.id, services: cart.join(',') } }));

  const writeReview = () => {
    if (!signedIn) openLoginSheet();
    else if (!reviewable.data?.length) setSheet('not-eligible');
    else router.push({ pathname: '/business/[slug]/review', params: { slug } });
  };

  const switchTab = (next: Tab) => setTab(next);

  const serviceMeta = (s: (typeof serviceList)[number], withCategory: boolean) => {
    const duration = serviceDuration(s.duration_minutes);
    if (isHomeVisit(s, biz) && solo) return [duration, HOME_VISIT_LABEL].filter(Boolean).join(' · ');
    if (withCategory) return [s.category?.name, duration].filter(Boolean).join(' · ');
    return [duration, bookingsText(s.booking_count)].filter(Boolean).join(' · ');
  };

  const serviceRows = (list: typeof serviceList, withCategory: boolean) => (
    <Rows loading={services.isPending} error={services.isError} onRetry={() => void services.refetch()} empty="No services to book yet.">
      {list.map((s) => (
        <ServiceRow
          key={s.id}
          title={s.title}
          photo={s.media[0]?.url}
          meta={serviceMeta(s, withCategory)}
          price={formatPrice(s.price_amount, { currency: s.currency })}
          inCart={cart.includes(s.id)}
          onToggleCart={() => toggleCart(s.id)}
        />
      ))}
    </Rows>
  );

  const portfolioGrid = (limit?: number) => {
    const shown = limit ? portfolio.slice(0, limit) : portfolio;
    const tile = (width - L.sheetPadding * 2 - L.portfolioGap * (L.portfolioColumns - 1)) / L.portfolioColumns;
    return (
      <View style={styles.grid}>
        {shown.map((p, i) => (
          <Pressable key={p} onPress={() => setViewer({ photos: portfolio, index: i })} accessibilityRole="imagebutton" accessibilityLabel={`Work photo ${i + 1}`}>
            <Image source={{ uri: api.media.url(p) ?? undefined }} style={[styles.tile, { width: tile, height: tile }]} contentFit="cover" />
          </Pressable>
        ))}
      </View>
    );
  };

  const tabContent = (): ReactNode => {
    switch (tab) {
      case 'Popular':
        return (
          <>
            <View style={styles.headingRow}>
              <V2Text variant="h4" color="dark" accessibilityRole="header">
                Most booked
              </V2Text>
              <V2Text variant="body12Medium" color="muted">
                All time
              </V2Text>
            </View>
            <Rows loading={popular.isPending} error={popular.isError} onRetry={() => void popular.refetch()} empty="Nothing booked here yet.">
              {(popular.data ?? []).map((l) => {
                const service = l.type === 'service';
                const trip = biz.provider_type === 'tour_company';
                return (
                  <ServiceRow
                    key={l.id}
                    title={l.title}
                    photo={l.media[0]?.url}
                    meta={[serviceDuration(l.duration_minutes), bookingsText(l.booking_count)].filter(Boolean).join(' · ')}
                    price={formatPrice(l.price_amount, { currency: l.currency })}
                    inCart={cart.includes(l.id)}
                    onToggleCart={service ? () => toggleCart(l.id) : undefined}
                    onPress={!service && trip ? () => router.push({ pathname: '/trip/[id]', params: { id: l.id } }) : undefined}
                  />
                );
              })}
            </Rows>
          </>
        );
      case 'Services':
        if (solo) {
          return (
            <>
              {serviceRows(serviceList, false)}
              {portfolio.length ? (
                <View style={styles.work}>
                  <View style={styles.headingRow}>
                    <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
                      Recent work
                    </V2Text>
                    <Pressable onPress={() => switchTab('Portfolio')} hitSlop={8} accessibilityRole="button" accessibilityLabel="See all work">
                      <V2Text variant="body14Bold" color="muted">
                        See all
                      </V2Text>
                    </Pressable>
                  </View>
                  {portfolioGrid(L.portfolioColumns)}
                </View>
              ) : null}
            </>
          );
        }
        return (
          <>
            {categories.length > 1 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.chips}>
                <TagChip label={`All (${serviceList.length})`} selected={category === 'all'} onPress={() => setCategory('all')} accessibilityRole="tab" />
                {categories.map((c) => (
                  <TagChip key={c.value} label={c.label} selected={category === c.value} onPress={() => setCategory(c.value)} accessibilityRole="tab" />
                ))}
              </ScrollView>
            ) : null}
            {serviceRows(
              serviceList.filter((s) => category === 'all' || s.category?.slug === category),
              true,
            )}
          </>
        );
      case 'Portfolio':
        return portfolio.length ? portfolioGrid() : <EmptyState title="No work photos yet" body={`${biz.name} hasn’t added photos of their work yet.`} />;
      case 'Membership':
        return biz.plans.length === 0 ? (
          <EmptyState title="No memberships yet" body="This business doesn’t sell memberships on Moment yet." />
        ) : (
          biz.plans.map((plan, i) =>
            i === 0 ? (
              <FeaturedPlanCard
                key={plan.id}
                plan={plan}
                popular={biz.plans.length > 1}
                onPress={() => router.push({ pathname: '/membership/[id]', params: { id: plan.id } })}
              />
            ) : (
              <PlanRow key={plan.id} plan={plan} onPress={() => router.push({ pathname: '/membership/[id]', params: { id: plan.id } })} />
            ),
          )
        );
      case 'Reviews':
        return (
          <>
            {stats.data && stats.data.total > 0 ? <ReviewSummary rating={Number(biz.rating_avg)} total={stats.data.total} counts={stats.data.counts} /> : null}
            <WriteReviewBanner onPress={writeReview} />
            <Rows loading={reviews.isPending} error={reviews.isError} onRetry={() => void reviews.refetch()} empty="No reviews yet. Be the first after your visit.">
              {(reviews.data ?? []).map((r) => (
                <ReviewCard key={r.id} review={r} onOpenPhoto={(p, i) => setViewer({ photos: p, index: i })} />
              ))}
            </Rows>
          </>
        );
      case 'About': {
        const rows = hoursRows(biz.hours, biz.timezone);
        const team = biz.staff.filter((s) => s.display_name).map((s) => ({ id: s.id, name: s.display_name.split(/\s+/)[0] ?? s.display_name, avatar: s.avatar_url }));
        const languages = [...new Set(biz.staff.flatMap((s) => s.languages ?? []))];
        const reach = serviceAreaText(biz, area);
        const address = addressText(primary);
        return (
          <>
            {biz.description ? (
              <InfoCard title="About">
                <InfoText>{biz.description}</InfoText>
              </InfoCard>
            ) : null}
            {solo && biz.comes_to_you ? (
              <InfoCard title="Home visits">
                <InfoText>{reach ? `Comes to you ${reach.startsWith('within') ? reach : `in ${reach}`}.` : 'Comes to you at your home.'}</InfoText>
              </InfoCard>
            ) : null}
            {rows.length ? <HoursCard rows={rows} /> : null}
            {solo && languages.length ? (
              <InfoCard title="Languages">
                <InfoText>{languageNames(languages)}</InfoText>
              </InfoCard>
            ) : null}
            {!solo && team.length ? (
              <InfoCard title="Team">
                <TeamRow people={team} />
              </InfoCard>
            ) : null}
            {address ? (
              <LocationCard
                title={solo ? `Based in ${address}` : address}
                subtitle={location.distanceKm !== null ? formatDistanceKm(location.distanceKm) : null}
                onDirections={() => openInMaps(biz, location.point, address)}
              />
            ) : null}
          </>
        );
      }
    }
  };

  const bar =
    inCart.length > 0
      ? {
          label: `${inCart.length} service${inCart.length === 1 ? '' : 's'} · ${allHome && solo ? HOME_VISIT_LABEL : (serviceDuration(cartMinutes) ?? '')}`.replace(/ · $/, ''),
          value: formatPrice(cartTotal, { currency: biz.currency }),
          action: { label: 'Continue', onPress: continueToBooking },
        }
      : tab === 'About' && serviceList.length > 0
        ? {
            label: 'Ready to book?',
            value: `${serviceList.length} service${serviceList.length === 1 ? '' : 's'}`,
            action: { label: 'Book now', onPress: () => switchTab('Services') },
          }
        : null;

  return (
    <View style={styles.screen}>
      <ScreenStatusBar style={pinned ? 'dark' : 'light'} />
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={16}
        onScroll={(e) => {
          scrollY.current = e.nativeEvent.contentOffset.y;
          const pin = tabsY.current > 0 && scrollY.current >= tabsY.current - topBar;
          if (pin !== pinned) setPinned(pin);
        }}
        contentContainerStyle={{ paddingBottom: (bar ? v2Sizes.stickyBarSpace : 0) + insets.bottom + v2Space.screenBottom }}
      >
        <Hero photos={photos} width={width} height={L.heroHeight + insets.top} label={`Photos of ${biz.name}`} onOpen={(i) => setViewer({ photos, index: i })} />
        <View style={styles.sheet}>
          <IdentityCard
            name={biz.name}
            logo={biz.logo_url ?? biz.cover_url}
            round={solo}
            verified={biz.is_verified}
            subtitle={subtitle}
            rating={biz.rating_count > 0 ? ratingText(biz.rating_avg) : null}
            pills={pills}
          />
          <View
            onLayout={(e) => {
              tabsY.current = e.nativeEvent.layout.y + L.heroHeight + insets.top - L.sheetOverlap;
            }}
          >
            <FilterChips chips={tabs.map((t) => ({ value: t, label: t }))} value={tab} onChange={switchTab} accessibilityLabel="Sections" />
          </View>
          {tabContent()}
        </View>
      </ScrollView>

      {pinned ? (
        <View style={[styles.pinnedTabs, { paddingTop: topBar }]}>
          <FilterChips chips={tabs.map((t) => ({ value: t, label: t }))} value={tab} onChange={switchTab} accessibilityLabel="Sections" />
        </View>
      ) : null}

      <View style={[styles.topButtons, { top: insets.top + L.topButtonTop }]} pointerEvents="box-none">
        <BackButton />
        <View style={styles.topRight}>
          <Pressable
            onPress={() => bucket.openForBusiness(biz.id, { name: biz.name, subtitle, image: biz.logo_url ?? biz.cover_url })}
            accessibilityRole="button"
            accessibilityLabel={savedHere ? 'Saved to your bucket list' : 'Save to bucket list'}
            style={({ pressed }) => pressed && styles.pressed}
          >
            <HeartCircle saved={savedHere} size={v2Sizes.backButton} iconSize={L.topIcon} />
          </Pressable>
          <Pressable onPress={() => setSheet('share')} accessibilityRole="button" accessibilityLabel="Share" style={({ pressed }) => [styles.circle, pressed && styles.pressed]}>
            <Icon name="v2-share" size={L.topIcon} v2Color="dark" />
          </Pressable>
        </View>
      </View>

      {bar ? <StickyActionBar label={bar.label} value={bar.value} action={bar.action} /> : null}

      <ShareSheet
        visible={sheet === 'share'}
        onClose={() => setSheet(null)}
        title={`${biz.name} on Moment`}
        url={businessLink(biz.slug)}
        target={{ kind: 'business', id: biz.id }}
        preview={{ name: biz.name, subtitle, image: biz.logo_url ?? biz.cover_url }}
      />
      <BottomSheet
        visible={sheet === 'not-eligible'}
        onRequestClose={() => setSheet(null)}
        title="You can review after your visit"
        subtitle={`Reviews come from customers who booked ${biz.name} through Moment, so everyone can trust them.`}
        footer={<Button label="Got it" onPress={() => setSheet(null)} />}
      >
        <View />
      </BottomSheet>
      <PhotoViewer photos={viewer?.photos ?? null} index={viewer?.index ?? 0} onClose={() => setViewer(null)} />
    </View>
  );
}

/** A list with loading, error and empty states. */
function Rows({ loading, error, onRetry, empty, children }: { loading: boolean; error: boolean; onRetry: () => void; empty: string; children: ReactNode[] }) {
  if (loading) {
    return (
      <>
        <Skeleton width="100%" height={L.rowPhoto + L.rowPadding * 2} radius={L.rowRadius} />
        <Skeleton width="100%" height={L.rowPhoto + L.rowPadding * 2} radius={L.rowRadius} />
      </>
    );
  }
  if (error) return <EmptyState title="Couldn’t load this" body="Check your connection and try again." action={{ label: 'Try again', onPress: onRetry }} />;
  if (children.length === 0) {
    return (
      <V2Text variant="body14Medium" color="muted" align="center" style={styles.empty}>
        {empty}
      </V2Text>
    );
  }
  return <>{children}</>;
}

function LoadingPage({ heroHeight }: { heroHeight: number }) {
  return (
    <View style={styles.screen}>
      <ScreenStatusBar style="light" />
      <Skeleton width="100%" height={heroHeight} radius={0} />
      <View style={styles.sheet}>
        <Skeleton width="100%" height={L.logo + L.identityPadding * 2 + 40} radius={v2Radii.card} />
        <Skeleton width="70%" height={40} radius={L.chipRadius} />
        <Skeleton width="100%" height={L.rowPhoto + L.rowPadding * 2} radius={L.rowRadius} />
        <Skeleton width="100%" height={L.rowPhoto + L.rowPadding * 2} radius={L.rowRadius} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  errorPage: { paddingHorizontal: v2Space.screenX, gap: v2Space.titleBottom },
  errorCard: { marginTop: v2Space.titleTop },
  sheet: {
    marginTop: -L.sheetOverlap,
    padding: L.sheetPadding,
    gap: L.sheetGap,
    borderTopLeftRadius: v2Radii.sheet,
    borderTopRightRadius: v2Radii.sheet,
    backgroundColor: v2Colors.bg,
  },
  headingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: v2Space.rowGap },
  bleed: { flexGrow: 0, marginHorizontal: -L.sheetPadding },
  chips: { gap: L.chipGap, paddingHorizontal: L.sheetPadding },
  work: { gap: v2Space.cardGap },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: L.portfolioGap },
  tile: { borderRadius: L.portfolioRadius, backgroundColor: v2Colors.card },
  empty: { paddingVertical: v2Space.emptyY },
  pinnedTabs: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: L.sheetPadding,
    paddingBottom: L.pinnedTabsBottom,
    backgroundColor: v2Colors.bg,
  },
  topButtons: { position: 'absolute', left: v2Space.screenX, right: v2Space.screenX, flexDirection: 'row', justifyContent: 'space-between' },
  topRight: { flexDirection: 'row', gap: L.topButtonGap },
  circle: {
    width: v2Sizes.backButton,
    height: v2Sizes.backButton,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: v2Opacity.pressed },
});
