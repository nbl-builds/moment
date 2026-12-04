import { v2Colors, v2MenuExtras as X, v2Opacity, v2Radii, v2Space } from '@moment/shared';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { Icon } from '@/components/ui';
import { BackButton, EmptyState, ListCard, PageTitle, V2Text } from '@/components/v2';
import { useAppSettings, type AppSettings } from '@/features/profile/queries';

type Network = keyof AppSettings['socialLinks'];

/** Figma order (2016:2769). Facebook has its icon; the others show their first letter. */
const NETWORKS: { key: Network; label: string }[] = [
  { key: 'facebook', label: 'Facebook' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'tiktok', label: 'TikTok' },
  { key: 'youtube', label: 'YouTube' },
  { key: 'x', label: 'X' },
];

/** "https://www.instagram.com/moment.app" -> "@moment.app"; YouTube shows the channel name from the link. */
function handle(network: Network, url: string): string {
  const path = url.replace(/^https?:\/\/[^/]+\/?/, '').split(/[/?#]/)[0] ?? '';
  const name = decodeURIComponent(path.replace(/^@/, ''));
  if (!name) return url.replace(/^https?:\/\/(www\.)?/, '');
  if (network === 'youtube') return name.replace(/^c\//, '').replace(/[-_]/g, ' ');
  return `@${name}`;
}

/** Follow us (2016:2738): Moment's social accounts from config (`app.social_links`), each with Follow. */
export default function FollowUsScreen() {
  const insets = useSafeAreaInsets();
  const settings = useAppSettings();
  const links = settings.data?.socialLinks ?? {};
  const shown = NETWORKS.filter((n) => Boolean(links[n.key]));

  const follow = (n: (typeof NETWORKS)[number]) => {
    const url = links[n.key];
    if (url) Linking.openURL(url).catch(() => showToast(`Couldn’t open ${n.label}`));
  };

  let body;
  if (settings.isPending) body = <ActivityIndicator color={v2Colors.dark} />;
  else if (settings.isError)
    body = <EmptyState title="Couldn’t load our accounts" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void settings.refetch() }} />;
  else if (shown.length === 0) body = <EmptyState title="Our accounts are coming soon" body="Check back for trip ideas and offers." />;
  else
    body = (
      <ListCard>
        {shown.map((n) => {
          const name = handle(n.key, links[n.key] ?? '');
          return (
            <View key={n.key} style={styles.row}>
              <View style={styles.tile}>
                {n.key === 'facebook' ? (
                  <Icon name="v2-facebook" size={X.followIcon} v2Color="dark" />
                ) : (
                  <V2Text variant="body14Bold" color="dark">
                    {n.label[0]}
                  </V2Text>
                )}
              </View>
              <View style={styles.text}>
                <V2Text variant="body15Bold" color="dark">
                  {n.label}
                </V2Text>
                <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
                  {name}
                </V2Text>
              </View>
              <Pressable
                onPress={() => follow(n)}
                accessibilityRole="link"
                accessibilityLabel={`Follow Moment on ${n.label}`}
                style={({ pressed }) => [styles.key, pressed && styles.pressed]}
              >
                <V2Text variant="body12Bold" color="dark">
                  Follow
                </V2Text>
              </Pressable>
            </View>
          );
        })}
      </ListCard>
    );

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: insets.bottom + v2Space.screenBottom }}
        showsVerticalScrollIndicator={false}
      >
        <BackButton />
        <PageTitle title="Follow us" subtitle="Trip ideas, new places and offers, every week." />
        {body}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  pressed: { opacity: v2Opacity.pressed },
  row: { flexDirection: 'row', alignItems: 'center', gap: v2Space.rowGap, paddingHorizontal: v2Space.rowX, paddingVertical: X.followY },
  tile: { width: X.initials, height: X.initials, borderRadius: v2Radii.round, alignItems: 'center', justifyContent: 'center', backgroundColor: v2Colors.bg },
  text: { flex: 1, gap: v2Space.lineGap },
  key: { paddingHorizontal: X.keyX, paddingVertical: X.keyY, borderRadius: X.keyRadius, backgroundColor: v2Colors.limeSoft },
});
