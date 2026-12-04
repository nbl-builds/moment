import { DEFAULT_PRIVACY_PREFS, v2Account as A, v2Colors, v2MenuExtras as X, v2Opacity, v2Space, type PrivacyPrefs } from '@moment/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { BackButton, EmptyState, PageTitle, Toggle, V2Text } from '@/components/v2';
import { setGuestMode } from '@/features/auth/guest-mode';
import { resetTo } from '@/features/auth/sign-in-flow';
import { useMyProfile, useSession } from '@/features/auth/use-session';
import { ConfirmSheet } from '@/features/groups/components/confirm-sheet';
import { requestAccountDeletion, requestDataExport } from '@/features/profile/mock';
import { api } from '@/lib/api';

// "Show my profile to group members" (profile_visible_to_groups, Name, photo and
// adventure type) is hidden until group member lists respect it; profiles are
// readable app-wide today. See docs/ROADMAP.md "To wire after UI".
const SHARING: { key: keyof PrivacyPrefs; title: string; note: string }[] = [
  { key: 'hide_phone', title: 'Hide my phone number', note: 'Only show it to pros I book' },
  { key: 'findable_by_contact', title: 'Let friends find me', note: 'By phone number or email' },
];

/**
 * Privacy and sharing (2015:2876): Hide my phone number and Let friends find me,
 * saved to `privacy_prefs` and enforced in `group_member_phones` and
 * `find_people` (migration 048); then Download my data and Delete my data
 * (both mocked requests).
 */
export default function PrivacyScreen() {
  const insets = useSafeAreaInsets();
  const session = useSession();

  let body: ReactNode;
  if (session === undefined) body = <ActivityIndicator color={v2Colors.dark} />;
  else if (session === null) body = <EmptyState title="Sign in to manage your privacy" body="Choose who sees your profile and your number." />;
  else
    body = (
      <>
        <Sharing />
        <YourData />
      </>
    );

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: insets.bottom + v2Space.screenBottom }}
        showsVerticalScrollIndicator={false}
      >
        <BackButton />
        <PageTitle title="Privacy and sharing" />
        <View style={styles.content}>{body}</View>
      </ScrollView>
    </View>
  );
}

function Sharing() {
  const me = useMyProfile();
  const queryClient = useQueryClient();
  const [override, setOverride] = useState<Partial<PrivacyPrefs>>({});
  const saved: PrivacyPrefs = { ...DEFAULT_PRIVACY_PREFS, ...((me.data?.private?.privacy_prefs ?? {}) as Partial<PrivacyPrefs>) };
  const prefs = { ...saved, ...override };

  const toggle = async (key: keyof PrivacyPrefs, value: boolean) => {
    setOverride((o) => ({ ...o, [key]: value }));
    try {
      await api.profile.updatePrivacy({ ...prefs, [key]: value });
      await queryClient.invalidateQueries({ queryKey: ['me'] });
      setOverride((o) => {
        const { [key]: _done, ...rest } = o;
        return rest;
      });
    } catch {
      setOverride((o) => ({ ...o, [key]: !value }));
      showToast('Couldn’t save the setting. Try again.');
    }
  };

  return (
    <View style={styles.card}>
      <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
        Sharing
      </V2Text>
      {me.isPending ? (
        <ActivityIndicator color={v2Colors.dark} />
      ) : me.isError ? (
        <Pressable onPress={() => void me.refetch()} accessibilityRole="button">
          <V2Text variant="body14Medium" color="muted">
            Couldn’t load your settings. Tap to try again
          </V2Text>
        </Pressable>
      ) : (
        SHARING.map((s) => (
          <View key={s.key} style={styles.row}>
            <View style={styles.text}>
              <V2Text variant="body15Bold" color="dark">
                {s.title}
              </V2Text>
              <V2Text variant="body12Medium" color="muted">
                {s.note}
              </V2Text>
            </View>
            <Toggle value={prefs[s.key]} onChange={(v) => void toggle(s.key, v)} accessibilityLabel={s.title} />
          </View>
        ))
      )}
    </View>
  );
}

async function signOut() {
  await api.auth.signOut().catch(() => undefined);
  await setGuestMode(false);
  resetTo('/onboarding');
}

function YourData() {
  const [busy, setBusy] = useState<'export' | 'delete' | null>(null);
  const [confirm, setConfirm] = useState(false);

  const download = async () => {
    setBusy('export');
    try {
      const res = await requestDataExport();
      Alert.alert('We’re preparing your data', `We’ll email you a download link within ${res.readyWithinHours} hours.\n\nReference: ${res.reference}`);
    } catch {
      showToast('Couldn’t request your data. Try again.');
    } finally {
      setBusy(null);
    }
  };

  const remove = async () => {
    setBusy('delete');
    try {
      const res = await requestAccountDeletion({});
      setConfirm(false);
      Alert.alert(
        'Your account will be deleted',
        `You’ll be signed out now. Your account will be deleted for good in ${res.deleteAfterDays} days. Sign in before then if you change your mind.\n\nReference: ${res.reference}`,
        [{ text: 'OK', onPress: () => void signOut() }],
        { cancelable: false },
      );
    } catch {
      showToast('Couldn’t delete your account. Try again.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={styles.card}>
      <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
        Your data
      </V2Text>
      <DataRow title="Download my data" note="Get a copy of everything Moment stores" loading={busy === 'export'} onPress={() => void download()} />
      <DataRow title="Delete my data" note="Removes your account and history" danger onPress={() => setConfirm(true)} />
      <ConfirmSheet
        visible={confirm}
        title="Delete your data?"
        body="Your account closes now and is deleted for good after 30 days. Booking and payment records are kept as the law requires."
        confirmLabel="Delete"
        loading={busy === 'delete'}
        onConfirm={() => void remove()}
        onClose={() => setConfirm(false)}
      />
    </View>
  );
}

function DataRow({ title, note, danger, loading, onPress }: { title: string; note: string; danger?: boolean; loading?: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={note}
      accessibilityState={{ busy: loading }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.text}>
        <V2Text variant="body15Bold" color={danger ? 'orangeText' : 'dark'}>
          {title}
        </V2Text>
        <V2Text variant="body12Medium" color="muted">
          {note}
        </V2Text>
      </View>
      {loading ? (
        <ActivityIndicator color={v2Colors.dark} />
      ) : (
        <V2Text variant="h3" color="muted">
          ›
        </V2Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  pressed: { opacity: v2Opacity.pressed },
  content: { gap: v2Space.stack },
  card: { gap: A.cardGap, padding: A.cardPadding, borderRadius: A.cardRadius, backgroundColor: v2Colors.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: v2Space.rowGap, paddingVertical: X.settingY },
  text: { flex: 1, gap: v2Space.lineGap },
});
