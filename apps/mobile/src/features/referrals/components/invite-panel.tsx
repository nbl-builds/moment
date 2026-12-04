import { formatPrice, v2Account as A, v2Colors, v2MenuExtras as X, v2Opacity, v2Radii, v2Space } from '@moment/shared';
import { useQuery } from '@tanstack/react-query';
import * as Clipboard from 'expo-clipboard';
import { ActivityIndicator, Linking, Platform, Pressable, Share, StyleSheet, View } from 'react-native';
import { showToast } from '@/components/toast';
import { EmptyState, ListCard, Pill, V2Text } from '@/components/v2';
import { useMyProfile } from '@/features/auth/use-session';
import { useAppSettings } from '@/features/profile/queries';
import { getMyReferral, listMyInvites, type ReferralInvite } from '../mock';

const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' });

/** "Sana Malik" -> "Sana M."; phone numbers stay as they are. */
function shortName(name: string): string {
  if (name.startsWith('+')) return name;
  const [first, ...rest] = name.trim().split(/\s+/);
  const last = rest.at(-1);
  return last ? `${first} ${last[0]?.toUpperCase()}.` : (first ?? name);
}

/** "Give a friend Rs 1,000 off their first booking. You get Rs 1,000 when they book." */
export function useInviteLine(): string {
  const settings = useAppSettings();
  const reward = settings.data?.referralReward != null ? formatPrice(settings.data.referralReward) : null;
  return reward
    ? `Give a friend ${reward} off their first booking. You get ${reward} when they book.`
    : 'Give a friend money off their first booking. You get credit when they book.';
}

/**
 * Invite friends body (2015:2826): dark link card with Copy and the WhatsApp,
 * Messages and More share keys, the Invited / Joined / Earned stats, then
 * Recent invites. Referrals are mocked (`features/referrals/mock.ts`).
 */
export function InvitePanel() {
  const settings = useAppSettings();
  const name = useMyProfile().data?.profile.display_name ?? '';
  const rewardAmount = settings.data?.referralReward;
  const reward = rewardAmount != null ? formatPrice(rewardAmount) : null;
  const referral = useQuery({ queryKey: ['referrals', 'me', name], queryFn: () => getMyReferral(name) });
  const invites = useQuery({
    queryKey: ['referrals', 'invites', rewardAmount],
    queryFn: () => listMyInvites(rewardAmount ?? 0),
    enabled: rewardAmount != null,
  });

  const link = referral.data?.link;
  const shown = link?.replace(/^https?:\/\//, '');
  const message = link ? `${reward ? `Here’s ${reward} off your first booking on Moment. ` : 'Join me on Moment. '}${link}` : '';

  const copy = async () => {
    if (!link) return;
    try {
      await Clipboard.setStringAsync(link);
      showToast('Link copied');
    } catch {
      showToast('Couldn’t copy the link');
    }
  };

  const more = async () => {
    if (!link) return;
    try {
      await Share.share({ message });
    } catch {
      showToast('Couldn’t open sharing');
    }
  };

  const open = (url: string, app: string) => {
    if (!link) return;
    Linking.openURL(url).catch(() => {
      showToast(`${app} isn’t available on this phone`);
      void more();
    });
  };

  const text = encodeURIComponent(message);
  const list = invites.data ?? [];
  const joined = list.filter((i) => i.status === 'joined');
  const earned = joined.reduce((sum, i) => sum + i.reward, 0);

  return (
    <View style={styles.content}>
      <View style={styles.linkCard}>
        <V2Text variant="body12Medium" color="mutedOnDark">
          Your link
        </V2Text>
        <View style={styles.linkBox}>
          {referral.isError ? (
            <Pressable onPress={() => void referral.refetch()} style={styles.flex} accessibilityRole="button">
              <V2Text variant="body14Bold" color="textOnDark" numberOfLines={1}>
                Couldn’t load your link. Tap to try again
              </V2Text>
            </Pressable>
          ) : (
            <V2Text variant="body14Bold" color="textOnDark" numberOfLines={1} style={styles.flex} selectable>
              {shown ?? 'Loading your link…'}
            </V2Text>
          )}
          <Pressable
            onPress={() => void copy()}
            disabled={!link}
            accessibilityRole="button"
            accessibilityLabel="Copy link"
            style={({ pressed }) => [styles.copy, pressed && styles.pressed]}
          >
            <V2Text variant="body12Bold" color="dark">
              Copy
            </V2Text>
          </Pressable>
        </View>
        <View style={styles.shareRow}>
          <ShareKey label="WhatsApp" disabled={!link} onPress={() => open(`whatsapp://send?text=${text}`, 'WhatsApp')} />
          <ShareKey label="Messages" disabled={!link} onPress={() => open(`sms:${Platform.OS === 'ios' ? '&' : '?'}body=${text}`, 'Messages')} />
          <ShareKey label="More" disabled={!link} onPress={() => void more()} />
        </View>
      </View>

      <View style={styles.stats}>
        <Stat label="Invited" value={invites.data ? String(list.length) : '…'} />
        <Stat label="Joined" value={invites.data ? String(joined.length) : '…'} />
        <Stat label="Earned" value={invites.data ? formatPrice(earned) : '…'} />
      </View>

      <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
        Recent invites
      </V2Text>
      {invites.isError ? (
        <EmptyState title="Couldn’t load your invites" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void invites.refetch() }} />
      ) : !invites.data ? (
        <ActivityIndicator color={v2Colors.dark} />
      ) : list.length === 0 ? (
        <EmptyState title="No invites yet" body={reward ? `Share your link. You both get ${reward} when a friend books.` : 'Share your link with a friend.'} />
      ) : (
        <ListCard>
          {list.map((i) => (
            <InviteRow key={i.id} invite={i} />
          ))}
        </ListCard>
      )}
    </View>
  );
}

function ShareKey({ label, disabled, onPress }: { label: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={`Share with ${label}`}
      style={({ pressed }) => [styles.share, pressed && styles.pressed, disabled && styles.disabled]}
    >
      <V2Text variant="body14Bold" color="textOnDark" numberOfLines={1}>
        {label}
      </V2Text>
    </Pressable>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat} accessible accessibilityLabel={`${label}: ${value}`}>
      <V2Text variant="body12Medium" color="muted">
        {label}
      </V2Text>
      <V2Text variant="body16Bold" color="dark" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </V2Text>
    </View>
  );
}

function InviteRow({ invite: i }: { invite: ReferralInvite }) {
  const name = shortName(i.name);
  const joined = i.status === 'joined';
  const when = joined && i.joined_at ? `Joined ${DATE.format(new Date(i.joined_at))}` : `Invited ${DATE.format(new Date(i.invited_at))}`;
  const pill = joined ? `${formatPrice(i.reward)} earned` : 'Pending';
  return (
    <View style={styles.row} accessible accessibilityLabel={`${name}, ${when}, ${pill}`}>
      <View style={styles.initials}>
        <V2Text variant="body14Bold" color="dark">
          {name.startsWith('+') ? '+' : (name[0] ?? '?').toUpperCase()}
        </V2Text>
      </View>
      <View style={styles.text}>
        <V2Text variant="body14Bold" color="dark" numberOfLines={1}>
          {name}
        </V2Text>
        <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
          {when}
        </V2Text>
      </View>
      <Pill label={pill} variant={joined ? 'limeSoft' : 'orangeSoft'} />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: v2Space.stack },
  flex: { flex: 1 },
  pressed: { opacity: v2Opacity.pressed },
  disabled: { opacity: v2Opacity.disabled },
  linkCard: { gap: A.cardGap, padding: A.cardPadding, borderRadius: A.cardRadius, backgroundColor: v2Colors.dark },
  linkBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: X.linkGap,
    paddingHorizontal: X.linkX,
    paddingVertical: X.linkY,
    borderRadius: X.linkRadius,
    backgroundColor: v2Colors.darkRaised,
  },
  copy: { paddingHorizontal: X.keyX, paddingVertical: X.keyY, borderRadius: X.keyRadius, backgroundColor: v2Colors.lime },
  shareRow: { flexDirection: 'row', gap: X.shareGap },
  share: {
    flex: 1,
    height: X.share,
    borderRadius: X.share / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.darkRaised,
  },
  stats: { flexDirection: 'row', gap: X.shareGap },
  stat: { flex: 1, gap: v2Space.lineGap, paddingHorizontal: X.statX, paddingVertical: X.statY, borderRadius: X.statRadius, backgroundColor: v2Colors.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: v2Space.rowGap, paddingHorizontal: v2Space.rowX, paddingVertical: v2Space.rowY },
  initials: {
    width: X.initials,
    height: X.initials,
    borderRadius: v2Radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.bg,
  },
  text: { flex: 1, gap: v2Space.lineGap },
});
