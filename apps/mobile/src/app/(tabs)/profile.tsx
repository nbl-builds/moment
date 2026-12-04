import { formatPrice, typeByCode, v2Colors, v2Menu as M, v2Opacity, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import * as Application from 'expo-application';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { Image } from 'expo-image';
import { router, type Href } from 'expo-router';
import * as StoreReview from 'expo-store-review';
import { useState, type ReactNode } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { Icon, type IconName } from '@/components/ui';
import { Button, ListCard, ListRow, UnreadDot, V2Text } from '@/components/v2';
import { setGuestMode } from '@/features/auth/guest-mode';
import { useLoginSheet } from '@/features/auth/login-sheet-provider';
import { resetTo } from '@/features/auth/sign-in-flow';
import { useMyProfile, useSession } from '@/features/auth/use-session';
import { ConfirmSheet } from '@/features/groups/components/confirm-sheet';
import { useHideTabBarWhile } from '@/features/navigation/tab-bar-visibility';
import { useNewOffersCount } from '@/features/offers/seen';
import { FollowUsSheet } from '@/features/profile/components/follow-us-sheet';
import { useAppSettings, useUnreadCount } from '@/features/profile/queries';
import { useWalletBalance } from '@/features/wallet/queries';
import { api } from '@/lib/api';

/** "1.0.0 (12)": the store build's version; in Expo Go, the app.json version. */
function appVersion(): string {
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient) return Constants.expoConfig?.version ?? '';
  const version = Application.nativeApplicationVersion ?? Constants.expoConfig?.version ?? '';
  const build = Application.nativeBuildVersion;
  return build ? `${version} (${build})` : version;
}

/**
 * Menu tab (2013:2625, full scroll 2013:2389): profile card with the
 * adventure type, Wallet / Offers / Invite tiles, then Account, Your stuff,
 * Moment for business, Support and Legal, Sign out and the version. Guests get
 * a sign-in card; rows that need an account open the login sheet.
 */
export default function MenuTab() {
  const insets = useSafeAreaInsets();
  const session = useSession();
  const me = useMyProfile();
  const unread = useUnreadCount();
  const newOffers = useNewOffersCount();
  const settings = useAppSettings();
  const balance = useWalletBalance();
  const { openLoginSheet } = useLoginSheet();
  const [sheet, setSheet] = useState<'signOut' | 'follow' | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  useHideTabBarWhile(sheet !== null);

  const signedIn = Boolean(session);
  /** Rows that need an account open the login sheet for guests. */
  const go = (href: Href, needsAccount = true) => (needsAccount && !signedIn ? openLoginSheet() : router.push(href));

  const rateUs = async () => {
    try {
      if ((await StoreReview.isAvailableAsync()) && (await StoreReview.hasAction())) {
        await StoreReview.requestReview();
        return;
      }
    } catch {
      // Fall through to the store page.
    }
    const url = Platform.OS === 'ios' ? settings.data?.storeUrls.ios : settings.data?.storeUrls.android;
    if (url) await Linking.openURL(url).catch(() => showToast('Couldn’t open the store'));
    else showToast('Rating opens once Moment is in the store');
  };

  const signOut = async () => {
    setSigningOut(true);
    await api.auth.signOut().catch(() => undefined);
    await setGuestMode(false);
    setSheet(null);
    resetTo('/onboarding');
  };

  const profile = me.data?.profile;
  const photo = api.media.url(profile?.avatar_url ?? null);
  const name = profile?.display_name || 'Your profile';
  const type = typeByCode(profile?.badge?.code);
  const unreadCount = unread.data ?? 0;
  const reward = settings.data ? formatPrice(settings.data.referralReward) : null;

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: v2Space.screenBottom }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <V2Text variant="h2" color="dark" accessibilityRole="header">
            Menu
          </V2Text>
          <Pressable
            onPress={() => go('/notifications')}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={unreadCount ? `Notifications, ${unreadCount} unread` : 'Notifications'}
            style={({ pressed }) => [styles.bell, pressed && styles.pressed]}
          >
            <Icon name="v2-notification" size={M.bellIcon} v2Color="dark" />
            {unreadCount ? <UnreadDot style={styles.bellDot} /> : null}
          </Pressable>
        </View>

        <View style={styles.content}>
          {signedIn ? (
            <View style={styles.card}>
              <Pressable
                onPress={() => router.push('/me')}
                accessibilityRole="button"
                accessibilityLabel={`${name}. Show profile`}
                style={({ pressed }) => [styles.cardRow, pressed && styles.pressed]}
              >
                <View style={styles.photo}>
                  {photo ? (
                    <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" />
                  ) : (
                    <V2Text variant="h4" color="lime">
                      {name.charAt(0).toUpperCase()}
                    </V2Text>
                  )}
                </View>
                <View style={styles.flex}>
                  <V2Text variant="body16Bold" color="textOnDark" numberOfLines={1}>
                    {name}
                  </V2Text>
                  <V2Text variant="body12Medium" color="mutedOnDark">
                    Show profile
                  </V2Text>
                </View>
                <V2Text variant="h3" color="mutedOnDark" accessible={false}>
                  ›
                </V2Text>
              </Pressable>
              <Pressable
                onPress={() => router.push(type ? '/me/badge' : '/quiz')}
                accessibilityRole="button"
                accessibilityLabel={type ? `Your adventure type: ${type.name}. View stats` : 'Take the Adventure Quiz'}
                style={({ pressed }) => [styles.badge, pressed && styles.pressed]}
              >
                <View style={styles.badgeTile}>
                  <V2Text variant="body14Bold" color="dark">
                    {type?.initials ?? '?'}
                  </V2Text>
                </View>
                <View style={styles.flex}>
                  <V2Text variant="body12Medium" color="mutedOnDark">
                    Your adventure type
                  </V2Text>
                  <V2Text variant="body15Bold" color="textOnDark" numberOfLines={1}>
                    {type?.name ?? 'Take the quiz to find out'}
                  </V2Text>
                </View>
                <View style={styles.stats}>
                  <V2Text variant="body12Bold" color="dark">
                    {type ? 'View stats' : 'Start'}
                  </V2Text>
                </View>
              </Pressable>
            </View>
          ) : (
            <View style={[styles.card, styles.guest]}>
              <V2Text variant="h4" color="textOnDark">
                Sign in or create an account
              </V2Text>
              <V2Text variant="body14Medium" color="mutedOnDark">
                Book places, save favourites and plan with friends.
              </V2Text>
              <Button label="Sign in" variant="lime" onPress={() => openLoginSheet()} />
            </View>
          )}

          {signedIn ? (
            <View style={styles.tiles}>
              <QuickTile icon="v2-diamond" label="Wallet" value={balance.data == null ? '…' : formatPrice(balance.data)} onPress={() => go('/wallet')} />
              <QuickTile icon="v2-apps" label="Offers" value={newOffers ? `${newOffers} new` : 'See all'} onPress={() => go('/offers')} />
              <QuickTile icon="v2-users" label="Invite" value={reward ? `Get ${reward}` : 'Invite'} onPress={() => go('/invite')} />
            </View>
          ) : null}

          <Group title="Account">
            <MenuRow icon="v2-users" title="Personal information" onPress={() => go('/me/edit')} />
            <MenuRow icon="v2-cart" title="Payment methods" onPress={() => go('/payment-methods')} />
            <MenuRow icon="v2-diamond" title="Wallet" onPress={() => go('/wallet')} />
            <MenuRow icon="v2-diamond" title="Membership" onPress={() => go('/memberships')} />
            <MenuRow icon="v2-notification" title="Notifications" count={unreadCount} onPress={() => go('/notifications')} />
            <MenuRow icon="v2-lock" title="Privacy and sharing" onPress={() => go('/privacy')} />
          </Group>

          <Group title="Your stuff">
            <MenuRow icon="v2-heart" title="Bucket List" onPress={() => go('/bucket-list')} />
            <MenuRow icon="v2-backpack" title="Adventure Quiz" onPress={() => go(type ? '/me/badge' : '/quiz', Boolean(type))} />
            <MenuRow icon="v2-idea" title="Recommend a place" onPress={() => go('/recommend')} />
          </Group>

          <Group title="Moment for business">
            {/* List your business (2016:2811) is built in Phase 11b. */}
            <MenuRow icon="v2-home" title="List your business" pill="New" onPress={() => go({ pathname: '/coming-soon', params: { title: 'List your business', note: 'Bring your shop or your services to Moment. This opens here in the next update.' } }, false)} />
          </Group>

          <Group title="Support">
            <MenuRow icon="v2-chat" title="Get help" onPress={() => go('/help', false)} />
            <MenuRow icon="v2-star" title="Give us feedback" onPress={() => go('/feedback')} />
            <MenuRow icon="v2-share" title="Follow us" onPress={() => setSheet('follow')} />
            <MenuRow icon="v2-star-solid" title="Rate Moment" onPress={() => void rateUs()} />
          </Group>

          <Group title="Legal">
            <MenuRow icon="v2-menu" title="Privacy policy" onPress={() => go({ pathname: '/legal/[type]', params: { type: 'privacy' } }, false)} />
            <MenuRow icon="v2-menu" title="Terms and conditions" onPress={() => go({ pathname: '/legal/[type]', params: { type: 'terms' } }, false)} />
          </Group>

          {signedIn ? <Button label="Sign out" variant="white" shape="pill" onPress={() => setSheet('signOut')} /> : null}
          <V2Text variant="body12Medium" color="muted" align="center">
            {`Version ${appVersion()}`}
          </V2Text>
        </View>
      </ScrollView>

      <ConfirmSheet
        visible={sheet === 'signOut'}
        title="Sign out of Moment?"
        body="You can sign back in any time with your email."
        confirmLabel="Sign out"
        loading={signingOut}
        onConfirm={() => void signOut()}
        onClose={() => setSheet(null)}
      />
      <FollowUsSheet visible={sheet === 'follow'} onClose={() => setSheet(null)} />
    </View>
  );
}

function QuickTile({ icon, label, value, onPress }: { icon: IconName; label: string; value: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
    >
      <View style={styles.tileIcon}>
        <Icon name={icon} size={M.tileIcon} v2Color="dark" />
      </View>
      <V2Text variant="body12Medium" color="muted">
        {label}
      </V2Text>
      <V2Text variant="body14Bold" color="dark" numberOfLines={1}>
        {value}
      </V2Text>
    </Pressable>
  );
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.group}>
      <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
        {title}
      </V2Text>
      <ListCard>{children}</ListCard>
    </View>
  );
}

function MenuRow({ icon, title, count, pill, onPress }: { icon: IconName; title: string; count?: number; pill?: string; onPress: () => void }) {
  return (
    <ListRow
      title={title}
      accessibilityLabel={count ? `${title}, ${count} unread` : undefined}
      leading={
        <View style={styles.rowIcon}>
          <Icon name={icon} size={M.rowIcon} v2Color="dark" />
        </View>
      }
      trailing={
        <>
          {count ? (
            <View style={[styles.count, styles.countDark]}>
              <V2Text variant="body12Bold" color="lime">
                {String(count)}
              </V2Text>
            </View>
          ) : null}
          {pill ? (
            <View style={[styles.count, styles.countLime]}>
              <V2Text variant="body12Bold" color="dark">
                {pill}
              </V2Text>
            </View>
          ) : null}
          <V2Text variant="h3" color="muted" accessible={false}>
            ›
          </V2Text>
        </>
      }
      onPress={onPress}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  pressed: { opacity: v2Opacity.pressed },
  flex: { flex: 1, gap: v2Space.lineGap },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bell: {
    width: v2Sizes.backButton,
    height: v2Sizes.backButton,
    borderRadius: v2Radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.card,
  },
  bellDot: { position: 'absolute', top: M.bellDotTop, right: M.bellDotRight },
  content: { gap: M.contentGap, marginTop: M.contentTop },
  card: { gap: M.cardGap, padding: M.cardPadding, borderRadius: M.cardRadius, backgroundColor: v2Colors.dark },
  guest: { gap: v2Space.stack },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: M.cardRowGap },
  photo: {
    width: M.photo,
    height: M.photo,
    borderRadius: v2Radii.round,
    borderWidth: M.photoRing,
    borderColor: v2Colors.lime,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.darkRaised,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: M.cardRowGap,
    padding: M.badgePadding,
    borderRadius: M.badgeRadius,
    backgroundColor: v2Colors.darkRaised,
  },
  badgeTile: {
    width: M.badgeTile,
    height: M.badgeTile,
    borderRadius: M.badgeTileRadius,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.lime,
  },
  stats: { paddingHorizontal: M.statsX, paddingVertical: M.statsY, borderRadius: M.statsRadius, backgroundColor: v2Colors.lime },
  tiles: { flexDirection: 'row', gap: M.tilesGap },
  tile: { flex: 1, gap: M.tileGap, padding: M.tilePadding, borderRadius: M.tileRadius, backgroundColor: v2Colors.card },
  tileIcon: {
    width: M.tileIconCircle,
    height: M.tileIconCircle,
    borderRadius: v2Radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.limeSoft,
  },
  group: { gap: M.groupGap },
  rowIcon: {
    width: M.rowIconCircle,
    height: M.rowIconCircle,
    borderRadius: v2Radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.bg,
  },
  count: { paddingHorizontal: M.countX, paddingVertical: M.countY, borderRadius: M.countRadius },
  countDark: { backgroundColor: v2Colors.dark },
  countLime: { backgroundColor: v2Colors.lime },
});
