import { v2Colors, v2Home, v2Radii, v2Space } from '@moment/shared';
import type { UseQueryResult } from '@tanstack/react-query';
import { router, useFocusEffect, useLocalSearchParams, type Href } from 'expo-router';
import { useCallback, useState, type ReactNode } from 'react';
import { RefreshControl, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { EmptyState, PhotoCard } from '@/components/v2';
import { useLoginSheet } from '@/features/auth/login-sheet-provider';
import { useMyProfile, useSession } from '@/features/auth/use-session';
import { useUnread } from '@/features/bookings/queries';
import { openBusiness } from '@/features/business/navigation';
import { DiscoveryRow } from '@/features/discovery/discovery-row';
import { durationText, firstMedia, priceText, providerPill, providerSubtitle, ratingText, seatsText, shortName, tripPrice } from '@/features/discovery/labels';
import { openPick, pickRow } from '@/features/discovery/picks';
import type { HomeCategory } from '@/features/home/categories';
import { CategoryRow } from '@/features/home/components/category-row';
import { ComingUpCard } from '@/features/home/components/coming-up-card';
import { HomeHeader } from '@/features/home/components/home-header';
import { InviteBanner } from '@/features/home/components/invite-banner';
import { ProTile } from '@/features/home/components/pro-tile';
import { ProviderCard } from '@/features/home/components/provider-card';
import { QuizBanner } from '@/features/home/components/quiz-banner';
import { Rail } from '@/features/home/components/rail';
import { SectionHeader } from '@/features/home/components/section-header';
import { Skeleton } from '@/features/home/components/skeleton';
import { useHomeData } from '@/features/home/use-home-data';
import { OnboardingPermissions } from '@/features/permissions/onboarding-permissions';
import { useAppSettings } from '@/features/profile/queries';
import { cityLabel } from '@/features/profile/components/location-sheet';
import { hasFinishedQuizWaiting } from '@/features/quiz/progress';
import type { SeeAllKey } from '@/features/see-all/sections';
import { api } from '@/lib/api';

/** "Good morning" until noon, "Good afternoon" until 5 pm, then "Good evening". */
function greetingFor(date: Date, firstName: string | null | undefined): string {
  const hour = date.getHours();
  const part = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  return firstName ? `${part}, ${firstName}` : part;
}

/**
 * Home (App Design 2: 1988:3862, full scroll 1988:3572). Greeting and city,
 * chat and saved buttons, search, categories, the next booking, the quiz
 * banner, then Popular near you, Top pros, Group Trips and Just for you, and
 * the invite banner. Everything scrolls together on the grey page.
 * After sign up the location and notification sheets show on top (`?permissions=1`).
 */
export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { permissions } = useLocalSearchParams<{ permissions?: string }>();
  const session = useSession();
  const me = useMyProfile().data;
  const { openLoginSheet } = useLoginSheet();
  const data = useHomeData();
  const unread = useUnread();
  const settings = useAppSettings();

  const go = (href: Href) => router.push(href);
  const seeAll = (section: SeeAllKey) => () => go({ pathname: '/see-all/[section]', params: { section } });
  const openCategory = (c: HomeCategory) => {
    if (c.key === 'trips') return go({ pathname: '/see-all/[section]', params: { section: 'trips' } });
    if (!c.slugs) return go('/search');
    go({ pathname: '/see-all/[section]', params: { section: 'popular', category: c.key } });
  };

  // A guest finished the quiz, then signed in: back to the quiz to submit their
  // answers once the sign-up flow (and its permission sheets) is done. Only
  // while Home is on screen: an earlier Home under the sign-in screens must not.
  const signedIn = Boolean(session);
  const [permissionsDone, setPermissionsDone] = useState(permissions !== '1');
  useFocusEffect(
    useCallback(() => {
      if (!signedIn || !permissionsDone) return;
      let active = true;
      // A guest who finished the quiz and then signed in: save it now.
      void hasFinishedQuizWaiting().then((waiting) => {
        if (active && waiting) router.push({ pathname: '/quiz', params: { resume: '1' } });
      });
      return () => {
        active = false;
      };
    }, [signedIn, permissionsDone]),
  );

  // Ask once: drop the flag so a reload does not show the sheets again.
  const onPermissionsFinished = useCallback(() => {
    setPermissionsDone(true);
    router.setParams({ permissions: undefined });
  }, []);

  const next = data.nextBooking;

  return (
    <View style={styles.screen}>
      <Animated.ScrollView
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingBottom: v2Space.screenBottom }}
        refreshControl={<RefreshControl refreshing={data.refreshing} onRefresh={data.refresh} tintColor={v2Colors.dark} />}
      >
        <HomeHeader
          greeting={greetingFor(new Date(), me?.profile.display_name?.trim().split(/\s+/)[0])}
          place={data.city ? cityLabel(data.city) : null}
          hasUnread={unread.total > 0}
          onChat={() => (session ? go('/bookings') : openLoginSheet({ reason: 'book' }))}
          onSaved={() => (session ? go('/bucket-list') : openLoginSheet({ reason: 'save' }))}
          onSearch={() => go('/search')}
          onFilters={() => go('/filters')}
        />

        <View style={styles.categories}>
          <CategoryRow onPress={openCategory} />
        </View>

        {next ? (
          <View style={styles.section}>
            <SectionHeader title="Coming up" />
            <View style={styles.content}>
              <ComingUpCard
                photo={api.media.url(firstMedia(next.listing.media) ?? next.business.cover_url)}
                startsAt={next.starts_at}
                timeZone={next.business.timezone}
                title={next.listing.title}
                where={[next.business.name, next.location?.area].filter(Boolean).join(' · ')}
                onPress={() => go({ pathname: '/reservation/[id]', params: { id: next.id } })}
              />
            </View>
          </View>
        ) : null}

        <View style={styles.section}>
          <QuizBanner onPress={() => go('/quiz')} />
        </View>

        {(() => {
          // Every rail hides itself when empty or failed: say why the page is bare.
          const rails = [data.popular, data.pros, data.trips, data.picks];
          if (rails.some((q) => q.isPending || (q.data?.length ?? 0) > 0)) return null;
          const failed = rails.some((q) => q.isError);
          return (
            <View style={[styles.section, styles.notice]}>
              <EmptyState
                title={failed ? 'Couldn’t load places' : 'Nothing here yet'}
                body={failed ? 'Check your connection and try again.' : 'We’re still adding places in this city. Try another city or search.'}
                action={failed ? { label: 'Try again', onPress: () => void data.refresh() } : { label: 'Search', onPress: () => go('/search') }}
              />
            </View>
          );
        })()}

        <Section
          title="Popular near you"
          query={data.popular}
          onSeeAll={seeAll('popular')}
          skeleton={<RailSkeletons width={v2Home.popularWidth} height={v2Home.popularPhoto + 84} gap={v2Home.railGap} />}
        >
          {(items) => (
            <Rail
              data={items}
              keyOf={(p) => p.id}
              itemWidth={v2Home.popularWidth}
              gap={v2Home.railGap}
              accessibilityLabel="Popular near you"
              renderItem={({ item }) => (
                <ProviderCard
                  image={api.media.url(item.cover_url ?? item.logo_url)}
                  name={item.name}
                  subtitle={providerSubtitle(item)}
                  price={priceText(item.from_price, item.currency, true)}
                  rating={ratingText(item.rating_avg)}
                  pill={providerPill(item.provider_type, 'photo')}
                  onPress={() => openBusiness(item.slug)}
                />
              )}
            />
          )}
        </Section>

        <Section
          title="Top pros"
          query={data.pros}
          onSeeAll={seeAll('pros')}
          skeleton={<RailSkeletons width={v2Home.proWidth} height={v2Home.avatar + 88} gap={v2Home.proRailGap} />}
        >
          {(items) => (
            <Rail
              data={items}
              keyOf={(p) => p.id}
              itemWidth={v2Home.proWidth}
              gap={v2Home.proRailGap}
              accessibilityLabel="Top pros"
              renderItem={({ item }) => (
                <ProTile
                  avatar={api.media.url(item.logo_url ?? item.cover_url)}
                  name={shortName(item.name, item.provider_type)}
                  role={item.tagline ?? item.category_name}
                  rating={ratingText(item.rating_avg)}
                  onPress={() => openBusiness(item.slug)}
                />
              )}
            />
          )}
        </Section>

        <Section
          title="Group Trips"
          query={data.trips}
          onSeeAll={seeAll('trips')}
          skeleton={<RailSkeletons width={v2Home.tripWidth} height={v2Home.tripHeight} gap={v2Home.railGap} />}
        >
          {(items) => (
            <Rail
              data={items}
              keyOf={(t) => t.id}
              itemWidth={v2Home.tripWidth}
              gap={v2Home.railGap}
              accessibilityLabel="Group Trips"
              renderItem={({ item }) => (
                <PhotoCard
                  image={{ uri: api.media.url(item.cover_url) ?? undefined }}
                  title={item.title}
                  subtitle={[item.business_name, durationText(item.duration_minutes)].filter(Boolean).join(' · ')}
                  price={tripPrice(item.price_amount, item.currency, item.price_unit) ?? undefined}
                  pill={{ label: seatsText(item.seats_left), variant: 'lime' }}
                  width={v2Home.tripWidth}
                  height={v2Home.tripHeight}
                  onPress={() => go({ pathname: '/trip/[id]', params: { id: item.id } })}
                />
              )}
            />
          )}
        </Section>

        <Section
          title="Just for you"
          query={data.picks}
          onSeeAll={seeAll('for-you')}
          skeleton={<ListSkeletons count={3} />}
        >
          {(items) => (
            <View style={styles.list}>
              {items.map((p) => (
                <DiscoveryRow key={p.id} image={api.media.url(p.cover_url)} {...pickRow(p)} onPress={() => openPick(p)} />
              ))}
            </View>
          )}
        </Section>

        <View style={styles.section}>
          <InviteBanner reward={settings.data?.referralReward ?? null} onPress={() => go('/invite')} />
        </View>
      </Animated.ScrollView>

      {permissions === '1' && <OnboardingPermissions onFinished={onPermissionsFinished} />}
    </View>
  );
}

interface SectionProps<T> {
  title: string;
  query: UseQueryResult<T[]>;
  onSeeAll: () => void;
  skeleton: ReactNode;
  children: (items: T[]) => ReactNode;
}

/** A Home section: header and content; skeleton while loading; hidden when empty or failed. */
function Section<T>({ title, query, onSeeAll, skeleton, children }: SectionProps<T>) {
  const items = query.data ?? [];
  if (!query.isPending && (query.isError || items.length === 0)) return null;
  return (
    <View style={styles.section}>
      <SectionHeader title={title} onSeeAll={query.isPending ? undefined : onSeeAll} />
      <View style={styles.content}>{query.isPending ? skeleton : children(items)}</View>
    </View>
  );
}

function RailSkeletons({ width, height, gap }: { width: number; height: number; gap: number }) {
  return (
    <View style={[styles.skeletonRow, { gap }]}>
      {[0, 1, 2].map((i) => (
        <Skeleton key={i} width={width} height={height} radius={v2Radii.card} tone="white" />
      ))}
    </View>
  );
}

function ListSkeletons({ count }: { count: number }) {
  return (
    <View style={styles.list}>
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} width="100%" height={v2Home.rowPhoto + v2Home.rowPadding * 2} radius={v2Home.rowRadius} tone="white" />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  categories: { marginTop: v2Home.sectionGap },
  notice: { paddingHorizontal: v2Space.screenX },
  section: { marginTop: v2Home.sectionGap },
  content: { marginTop: v2Home.headerToContent },
  list: { gap: v2Home.listGap, paddingHorizontal: v2Space.screenX },
  skeletonRow: { flexDirection: 'row', paddingHorizontal: v2Space.screenX, overflow: 'hidden' },
});
