import { createGroupSchema, renameGroupSchema, v2Colors, v2Groups, v2Opacity, v2Radii, v2Sizes, v2Space, type GroupType } from '@moment/shared';
import { File } from 'expo-file-system';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { Icon } from '@/components/ui';
import { BackButton, Button, EmptyState, PageTitle, Radio, StepProgress, TextField, Toggle, V2Text } from '@/components/v2';
import { useLoginSheetForGuests } from '@/features/auth/guest-gate';
import { InterestPicker } from '@/features/groups/components/interest-picker';
import { GROUP_TYPE_META, GROUP_TYPE_ORDER } from '@/features/groups/labels';
import { useInterestTags, useRefreshGroups } from '@/features/groups/queries';
import { useUserPlace } from '@/features/home/use-user-place';
import { Skeleton } from '@/features/home/components/skeleton';
import { api } from '@/lib/api';

const G = v2Groups;
const MAX_INTERESTS = 10;

type Step = 1 | 2 | 3;
type Safety = { requiresApproval: boolean; verifiedOnly: boolean; womenOnly: boolean; hidePhone: boolean };

const STEP_COPY: Record<Step, { title: string; subtitle: string; next: string }> = {
  1: { title: 'Start a group', subtitle: 'Give it a name and tell us what it’s for. You can change this later.', next: 'Next: interests' },
  2: { title: 'What’s your group into?', subtitle: 'Pick a few. We’ll suggest places, pros and trips that fit everyone.', next: 'Next: privacy' },
  3: { title: 'Who can join?', subtitle: 'Private is best for friends and family. Public groups can be found by anyone.', next: 'Create group' },
};

const SAFETY_ROWS: { key: keyof Safety; title: string; subtitle: string; publicOnly: boolean }[] = [
  { key: 'requiresApproval', title: 'Approve each request', subtitle: 'You accept people before they join', publicOnly: true },
  { key: 'verifiedOnly', title: 'Verified members only', subtitle: 'CNIC and phone verified profiles', publicOnly: true },
  { key: 'womenOnly', title: 'Women only', subtitle: 'Only women can find and join', publicOnly: true },
  { key: 'hidePhone', title: 'Hide phone numbers', subtitle: 'Members chat inside Moment', publicOnly: false },
];

/**
 * Create group (1 Basics 1976:4226, 2 Interests 1976:4321, 3 Privacy
 * 1976:4400). Private by default; the safety switches apply to public groups
 * (hiding phone numbers applies to every group). Opens the new group after.
 */
export default function NewGroupScreen() {
  const insets = useSafeAreaInsets();
  useLoginSheetForGuests('join');
  const { place } = useUserPlace();
  const refresh = useRefreshGroups();
  const tags = useInterestTags();
  const [step, setStep] = useState<Step>(1);
  const [cover, setCover] = useState<{ uri: string; mimeType: string } | null>(null);
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [type, setType] = useState<GroupType | null>(null);
  const [interests, setInterests] = useState<string[]>([]);
  const [visibility, setVisibility] = useState<'private' | 'public'>('private');
  const [safety, setSafety] = useState<Safety>({ requiresApproval: true, verifiedOnly: false, womenOnly: false, hidePhone: true });
  const [saving, setSaving] = useState(false);

  const copy = STEP_COPY[step];
  const dirty = Boolean(cover || name.trim() || type || interests.length);

  const close = () => {
    if (!dirty || saving) return router.back();
    Alert.alert('Discard this group?', 'What you’ve entered so far will be lost.', [
      { text: 'Keep editing', style: 'cancel' },
      { text: 'Discard', style: 'destructive', onPress: () => router.back() },
    ]);
  };

  const pickCover = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8, allowsEditing: true, aspect: [16, 9] });
    const asset = result.canceled ? null : result.assets[0];
    if (asset) setCover({ uri: asset.uri, mimeType: asset.mimeType ?? 'image/jpeg' });
  };

  const toggleInterest = (id: string) =>
    setInterests((list) => {
      if (list.includes(id)) return list.filter((x) => x !== id);
      if (list.length >= MAX_INTERESTS) {
        showToast(`Pick up to ${MAX_INTERESTS}`);
        return list;
      }
      return [...list, id];
    });

  const create = async () => {
    const isPublic = visibility === 'public';
    const parsed = createGroupSchema.safeParse({
      name,
      destinationCity: place.city ?? undefined,
      visibility,
      isOpenToMatch: false,
      interestTagIds: interests,
      type: type ?? undefined,
      // Private groups only join by invite, so the public safety switches don't apply.
      // Women only always approves each request (no gender is stored yet).
      requiresApproval: isPublic ? safety.requiresApproval || safety.womenOnly : true,
      verifiedOnly: isPublic && safety.verifiedOnly,
      womenOnly: isPublic && safety.womenOnly,
      hidePhone: safety.hidePhone,
    });
    if (!parsed.success) {
      setStep(1);
      setNameError(parsed.error.issues[0]?.message ?? 'Give your group a name');
      return;
    }
    setSaving(true);
    try {
      let coverUrl: string | undefined;
      if (cover) {
        const body = await new File(cover.uri).arrayBuffer();
        const extension = cover.mimeType.split('/')[1]?.replace('jpeg', 'jpg') ?? 'jpg';
        coverUrl = await api.groups.uploadCover({ body, contentType: cover.mimeType, extension });
      }
      const group = await api.groups.create({ ...parsed.data, coverUrl });
      await refresh();
      router.replace({ pathname: '/group/[id]', params: { id: group.id } });
    } catch (e) {
      showToast(e instanceof Error && e.message ? `Couldn’t create the group. ${e.message}` : 'Couldn’t create the group. Please try again.');
      setSaving(false);
    }
  };

  const next = () => {
    if (step === 1) {
      const parsed = renameGroupSchema.safeParse({ name });
      if (!parsed.success) {
        setNameError(parsed.error.issues[0]?.message ?? 'Give your group a name');
        return;
      }
      if (!type) {
        showToast('Pick what the group is for');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    } else {
      void create();
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingBottom: v2Sizes.stickyBarSpace, paddingHorizontal: v2Space.screenX }}
      >
        <View style={styles.topRow}>
          {step === 1 ? (
            <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Close" style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
              <Icon name="v2-plus" size={v2Sizes.fieldIcon} v2Color="dark" style={styles.cross} />
            </Pressable>
          ) : (
            <BackButton onPress={() => setStep((s) => (s - 1) as Step)} />
          )}
          <View style={styles.steps}>
            <StepProgress steps={3} done={step} style={styles.stepsBar} />
          </View>
        </View>
        <V2Text variant="body12Bold" color="muted" style={styles.stepLabel}>
          Step {step} of 3
        </V2Text>
        <PageTitle title={copy.title} subtitle={copy.subtitle} belowBackButton={false} />

        {step === 1 ? (
          <View style={styles.form}>
            <Pressable
              onPress={() => void pickCover()}
              accessibilityRole="button"
              accessibilityLabel={cover ? 'Change the cover photo' : 'Add a cover photo'}
              style={({ pressed }) => [styles.cover, pressed && styles.pressed]}
            >
              <View style={styles.coverTile}>
                {cover ? (
                  <Image source={{ uri: cover.uri }} style={styles.fill} contentFit="cover" />
                ) : (
                  <V2Text variant="h3" color="dark">
                    +
                  </V2Text>
                )}
              </View>
              <View style={styles.flex}>
                <V2Text variant="body15Bold" color="dark">
                  {cover ? 'Cover photo added' : 'Add a cover photo'}
                </V2Text>
                <V2Text variant="body12Medium" color="muted">
                  {cover ? 'Tap to change it' : 'Helps friends spot the group'}
                </V2Text>
              </View>
            </Pressable>
            <TextField
              label="Group name"
              placeholder="Uni Friends"
              fill="card"
              value={name}
              onChangeText={(v) => {
                setName(v);
                setNameError(null);
              }}
              error={nameError}
              maxLength={60}
              returnKeyType="done"
            />
            <V2Text variant="body14Bold" color="dark" accessibilityRole="header">
              What’s it for?
            </V2Text>
            <View style={styles.types} accessibilityRole="radiogroup">
              {GROUP_TYPE_ORDER.map((t) => {
                const meta = GROUP_TYPE_META[t];
                const on = type === t;
                return (
                  <Pressable
                    key={t}
                    onPress={() => setType(t)}
                    accessibilityRole="radio"
                    accessibilityLabel={`${meta.label}, ${meta.subtitle}`}
                    accessibilityState={{ selected: on }}
                    style={({ pressed }) => [styles.type, on && styles.typeOn, pressed && styles.pressed]}
                  >
                    <View style={[styles.typeIcon, on && styles.typeIconOn]}>
                      <Icon name={meta.icon} size={G.typeIcon} v2Color="dark" />
                    </View>
                    <View>
                      <V2Text variant="body15Bold" color={on ? 'textOnDark' : 'dark'}>
                        {meta.label}
                      </V2Text>
                      <V2Text variant="body12Medium" color={on ? 'mutedOnDark' : 'muted'}>
                        {meta.subtitle}
                      </V2Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {step === 2 ? (
          <View style={styles.interests}>
            {tags.isPending ? (
              <Skeleton width="100%" height={G.tileSkeleton * 2} radius={G.noteRadius} />
            ) : tags.isError ? (
              <EmptyState title="Couldn’t load interests" body="You can skip this and add them later." action={{ label: 'Try again', onPress: () => void tags.refetch() }} />
            ) : (
              <InterestPicker tags={tags.data ?? []} selected={interests} onToggle={toggleInterest} />
            )}
            <View style={styles.note}>
              <V2Text variant="body12Medium" color="dark">
                Members add their own interests when they join, so picks fit everyone.
              </V2Text>
            </View>
          </View>
        ) : null}

        {step === 3 ? (
          <View style={styles.form}>
            {(['private', 'public'] as const).map((v) => {
              const on = visibility === v;
              return (
                <Pressable
                  key={v}
                  onPress={() => setVisibility(v)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  style={({ pressed }) => [styles.option, on && styles.optionOn, pressed && styles.pressed]}
                >
                  <Radio selected={on} />
                  <View style={styles.flex}>
                    <V2Text variant="body16Bold" color={on ? 'textOnDark' : 'dark'}>
                      {v === 'private' ? 'Private' : 'Public'}
                    </V2Text>
                    <V2Text variant="body12Medium" color={on ? 'mutedOnDark' : 'muted'}>
                      {v === 'private' ? 'Only people you invite can see and join' : 'Anyone can find it and ask to join'}
                    </V2Text>
                  </View>
                </Pressable>
              );
            })}
            <V2Text variant="body14Bold" color="muted" accessibilityRole="header">
              Safety for public groups
            </V2Text>
            <View style={styles.safety}>
              {SAFETY_ROWS.map((r) => {
                // Women only is checked by approval for now, so Approve stays on.
                const forced = r.key === 'requiresApproval' && safety.womenOnly && visibility === 'public';
                const disabled = (r.publicOnly && visibility === 'private') || forced;
                return (
                  <View key={r.key} style={[styles.safetyRow, disabled && !forced && styles.disabled]}>
                    <View style={styles.flex}>
                      <V2Text variant="body14SemiBold" color="dark">
                        {r.title}
                      </V2Text>
                      <V2Text variant="body12Medium" color="muted">
                        {forced ? 'Always on for women-only groups' : r.subtitle}
                      </V2Text>
                    </View>
                    <Toggle
                      size="sm"
                      value={forced || (safety[r.key] && !(r.publicOnly && visibility === 'private'))}
                      disabled={disabled}
                      onChange={(value) => setSafety((s) => ({ ...s, [r.key]: value }))}
                      accessibilityLabel={r.title}
                    />
                  </View>
                );
              })}
            </View>
          </View>
        ) : null}
      </ScrollView>
      <View style={[styles.bottom, { paddingBottom: Math.max(insets.bottom, v2Space.stack) }]}>
        <Button label={copy.next} onPress={next} loading={saving} disabled={saving} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  flex: { flex: 1 },
  fill: { width: '100%', height: '100%' },
  pressed: { opacity: v2Opacity.pressed },
  disabled: { opacity: v2Opacity.disabled },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: v2Space.card },
  close: {
    width: v2Sizes.backButton,
    height: v2Sizes.backButton,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cross: { transform: [{ rotate: '45deg' }] },
  steps: { flex: 1 },
  stepsBar: { width: '100%', maxWidth: G.stepsWidth },
  stepLabel: { marginTop: G.stepsTop, marginBottom: v2Space.titleSubtitle },
  form: { gap: G.formGap },
  cover: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.stepperGap,
    paddingHorizontal: G.coverX,
    paddingVertical: G.coverY,
    borderRadius: G.coverRadius,
    backgroundColor: v2Colors.card,
  },
  coverTile: {
    width: G.coverTile,
    height: G.coverTile,
    borderRadius: G.coverTileRadius,
    overflow: 'hidden',
    backgroundColor: v2Colors.limeSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  types: { flexDirection: 'row', flexWrap: 'wrap', gap: G.typeGap },
  type: {
    flexBasis: '45%',
    flexGrow: 1,
    gap: G.typeInnerGap,
    paddingHorizontal: G.typeX,
    paddingVertical: G.typeY,
    borderRadius: G.typeRadius,
    backgroundColor: v2Colors.card,
  },
  typeOn: { backgroundColor: v2Colors.dark },
  typeIcon: {
    width: G.typeIconTile,
    height: G.typeIconTile,
    borderRadius: G.typeIconRadius,
    backgroundColor: v2Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  typeIconOn: { backgroundColor: v2Colors.lime },
  interests: { gap: G.interestSectionGap },
  note: { padding: G.notePadding, borderRadius: G.noteRadius, backgroundColor: v2Colors.limeSoft },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: G.optionGap,
    padding: G.optionPadding,
    borderRadius: G.optionRadius,
    backgroundColor: v2Colors.card,
  },
  optionOn: { backgroundColor: v2Colors.dark },
  safety: { paddingVertical: G.safetyY, borderRadius: G.optionRadius, backgroundColor: v2Colors.card },
  safetyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: G.safetyRowGap,
    paddingHorizontal: G.safetyRowX,
    paddingVertical: G.safetyRowY,
  },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: v2Space.screenX, paddingTop: v2Space.stack, backgroundColor: v2Colors.bg },
});
