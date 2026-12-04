import { spectrumOf, toLocalDate, typeByCode, v2Account as A, v2Colors, v2Opacity, v2Radii, v2Space, type SpectrumKey } from '@moment/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { File } from 'expo-file-system';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { Icon } from '@/components/ui';
import { BackButton, EmptyState, PageTitle, V2Text } from '@/components/v2';
import { useMyProfile } from '@/features/auth/use-session';
import { useMyGroups } from '@/features/groups/queries';
import { cityLabel } from '@/features/profile/components/location-sheet';
import { getVerificationStatus } from '@/features/profile/mock';
import { useAdventureStats, useQuizResults } from '@/features/quiz/queries';
import { api } from '@/lib/api';

/** Mini bars as drawn on Profile (2014:2590): Chill | Thrill and City | Nature put the first side on the right. */
const MINI_BARS: { key: SpectrumKey; flip: boolean }[] = [
  { key: 'pace', flip: true },
  { key: 'setting', flip: true },
  { key: 'company', flip: false },
  { key: 'style', flip: false },
];

/**
 * Profile (2014:2534): photo (tap to change), name, city and year joined,
 * bookings and groups, bio; Verify your identity until verified; the adventure
 * type with mini spectrum bars and View stats. Edit opens Personal information.
 */
export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const me = useMyProfile();
  const client = useQueryClient();
  const verification = useQuery({ queryKey: ['identity-verification'], queryFn: getVerificationStatus });
  const stats = useAdventureStats();
  const groups = useMyGroups();
  const { latest } = useQuizResults();
  const [uploading, setUploading] = useState(false);

  const header = (
    <View style={styles.header}>
      <BackButton />
      {me.data ? (
        <Pressable onPress={() => router.push('/me/edit')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Edit personal information">
          <V2Text variant="body14Bold" color="dark">
            Edit
          </V2Text>
        </Pressable>
      ) : null}
    </View>
  );

  if (!me.data) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX }]}>
        {header}
        <PageTitle title="Profile" />
        {me.isPending ? (
          <ActivityIndicator color={v2Colors.dark} />
        ) : (
          <EmptyState title="Couldn’t load your profile" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void me.refetch() }} />
        )}
      </View>
    );
  }

  const { profile } = me.data;
  const photo = api.media.url(profile.avatar_url);
  const name = profile.display_name || 'Your name';
  const verified = Boolean(profile.identity_verified_at);
  const inReview = verification.data === 'in_review';
  const type = typeByCode(profile.badge?.code);
  const place = [profile.home_city ? cityLabel(profile.home_city) : null, `Joined ${toLocalDate(profile.created_at).slice(0, 4)}`].filter(Boolean).join(' · ');
  const bookings = stats.data?.bookings;
  const groupCount = groups.data?.length;

  const changePhoto = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, allowsEditing: true, aspect: [1, 1] });
    const asset = result.canceled ? null : result.assets[0];
    if (!asset) return;
    setUploading(true);
    try {
      const mime = asset.mimeType ?? 'image/jpeg';
      const body = await new File(asset.uri).arrayBuffer();
      await api.profile.uploadAvatar({ body, contentType: mime, extension: mime.split('/')[1]?.replace('jpeg', 'jpg') ?? 'jpg' });
      await client.invalidateQueries({ queryKey: ['me'] });
      showToast('Profile photo updated');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Couldn’t upload the photo');
    } finally {
      setUploading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: insets.bottom + v2Space.screenBottom }}
        showsVerticalScrollIndicator={false}
      >
        {header}
        <PageTitle title="Profile" />
        <View style={styles.content}>
          <View style={styles.card}>
            <View style={styles.identity}>
              <Pressable
                onPress={() => void changePhoto()}
                disabled={uploading}
                accessibilityRole="button"
                accessibilityLabel={photo ? 'Change profile photo' : 'Add profile photo'}
                style={({ pressed }) => [styles.photo, pressed && styles.pressed]}
              >
                {photo ? (
                  <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" />
                ) : (
                  <V2Text variant="h3" color="muted">
                    {name.charAt(0).toUpperCase()}
                  </V2Text>
                )}
                {uploading ? (
                  <View style={styles.uploading}>
                    <ActivityIndicator color={v2Colors.textOnDark} />
                  </View>
                ) : null}
              </Pressable>
              <View style={styles.nameBlock}>
                <View style={styles.nameRow}>
                  <V2Text variant="h3" color="dark" numberOfLines={1} style={styles.shrink}>
                    {name}
                  </V2Text>
                  {verified ? <Icon name="verified-shield" size={18} accessibilityLabel="Identity verified" /> : null}
                </View>
                <V2Text variant="body12Medium" color="muted">
                  {place}
                </V2Text>
                <View style={styles.pills}>
                  {bookings != null ? <CountPill label={`${bookings} ${bookings === 1 ? 'booking' : 'bookings'}`} /> : null}
                  {groupCount != null ? <CountPill label={`${groupCount} ${groupCount === 1 ? 'group' : 'groups'}`} /> : null}
                </View>
              </View>
            </View>
            {profile.bio ? (
              <V2Text variant="body14Medium" color="dark">
                {profile.bio}
              </V2Text>
            ) : (
              <Pressable onPress={() => router.push('/me/edit')} accessibilityRole="button">
                <V2Text variant="body14Medium" color="muted">
                  Add a short bio so groups know you. Tap Edit.
                </V2Text>
              </Pressable>
            )}
          </View>

          {!verified ? (
            <View style={styles.verify}>
              <View style={styles.flex}>
                <V2Text variant="body15Bold" color="dark">
                  {inReview ? 'We’re checking your documents' : 'Verify your identity'}
                </V2Text>
                <V2Text variant="body12Medium" color="dark">
                  {inReview ? 'This usually takes a day. We’ll let you know.' : 'Get a verified badge. Some groups only accept verified members.'}
                </V2Text>
              </View>
              {inReview ? null : (
                <Pressable
                  onPress={() => router.push('/me/verify')}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.verifyKey, pressed && styles.pressed]}
                >
                  <V2Text variant="body12Bold" color="lime">
                    Verify
                  </V2Text>
                </Pressable>
              )}
            </View>
          ) : null}

          <Pressable
            onPress={() => router.push(type ? '/me/badge' : '/quiz')}
            accessibilityRole="button"
            accessibilityLabel={type ? `Adventure type: ${type.name}. View stats` : 'Take the Adventure Quiz'}
            style={({ pressed }) => [styles.typeCard, pressed && styles.pressed]}
          >
            <View style={styles.identity}>
              <View style={styles.typeTile}>
                <V2Text variant="body16Bold" color="dark">
                  {type?.initials ?? '?'}
                </V2Text>
              </View>
              <View style={styles.flex}>
                <V2Text variant="body12Medium" color="mutedOnDark">
                  Adventure type
                </V2Text>
                <V2Text variant="h3" color="textOnDark" numberOfLines={1}>
                  {type?.name ?? 'Not taken yet'}
                </V2Text>
              </View>
            </View>
            {latest
              ? MINI_BARS.map(({ key, flip }) => {
                  const s = spectrumOf(key);
                  const toRight = flip ? latest.scores[key] : 100 - latest.scores[key];
                  return <MiniBar key={key} left={flip ? s.right : s.left} right={flip ? s.left : s.right} percent={toRight} />;
                })
              : null}
            <View style={styles.footer}>
              <V2Text variant="body12Medium" color="mutedOnDark">
                {latest || type ? 'Retake the quiz anytime' : 'About 6 minutes, 16 types'}
              </V2Text>
              <V2Text variant="body14Bold" color="lime">
                {latest || type ? 'View stats' : 'Take the quiz'}
              </V2Text>
            </View>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

function CountPill({ label }: { label: string }) {
  return (
    <View style={styles.pill}>
      <V2Text variant="body12Bold" color="dark">
        {label}
      </V2Text>
    </View>
  );
}

/** Read-only bar: labels above, a 14pt lime knob `percent` of the way to the right label. */
function MiniBar({ left, right, percent }: { left: string; right: string; percent: number }) {
  return (
    <View style={styles.mini} accessible accessibilityLabel={`${percent >= 50 ? right : left} ${percent >= 50 ? percent : 100 - percent}%`}>
      <View style={styles.miniLabels}>
        <V2Text variant="body12Medium" color="mutedOnDark">
          {left}
        </V2Text>
        <V2Text variant="body12Medium" color="mutedOnDark">
          {right}
        </V2Text>
      </View>
      <View style={styles.miniTrack}>
        <View style={[styles.miniKnob, { left: `${percent}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pressed: { opacity: v2Opacity.pressed },
  flex: { flex: 1, gap: v2Space.lineGap },
  shrink: { flexShrink: 1 },
  content: { gap: A.cardGap },
  card: { gap: A.cardGap, padding: A.cardPadding, borderRadius: A.cardRadius, backgroundColor: v2Colors.card },
  identity: { flexDirection: 'row', alignItems: 'center', gap: A.photoGap },
  photo: {
    width: A.photo,
    height: A.photo,
    borderRadius: v2Radii.round,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.bg,
  },
  uploading: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: A.uploadScrim },
  nameBlock: { flex: 1, gap: A.nameGap },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: A.pillGap },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: A.pillGap },
  pill: { paddingHorizontal: A.pillX, paddingVertical: A.pillY, borderRadius: A.pillRadius, backgroundColor: v2Colors.bg },
  verify: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: A.cardGap,
    paddingHorizontal: A.verifyX,
    paddingVertical: A.verifyY,
    borderRadius: A.cardRadius,
    backgroundColor: v2Colors.limeSoft,
  },
  verifyKey: { paddingHorizontal: A.verifyKeyX, paddingVertical: A.verifyKeyY, borderRadius: A.verifyKeyRadius, backgroundColor: v2Colors.dark },
  typeCard: { gap: A.cardGap, padding: A.cardPadding, borderRadius: A.cardRadius, backgroundColor: v2Colors.dark },
  typeTile: { width: A.typeTile, height: A.typeTile, borderRadius: A.typeTileRadius, alignItems: 'center', justifyContent: 'center', backgroundColor: v2Colors.lime },
  mini: { gap: A.miniLabelGap },
  miniLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  miniTrack: { height: A.miniBar, borderRadius: A.miniBarRadius, backgroundColor: v2Colors.darkRaised, marginHorizontal: A.miniKnob / 2 },
  miniKnob: {
    position: 'absolute',
    top: (A.miniBar - A.miniKnob) / 2,
    width: A.miniKnob,
    height: A.miniKnob,
    marginLeft: -A.miniKnob / 2,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.lime,
  },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
