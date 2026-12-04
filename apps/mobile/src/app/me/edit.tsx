import {
  changeEmailSchema,
  emergencyContactSchema,
  formatPkPhone,
  formatPkPhoneInput,
  LIMITS,
  maskEmail,
  maskPhone,
  personalDetailsSchema,
  splitDisplayName,
  v2Account as A,
  v2Colors,
  v2Opacity,
  v2PersonalInfo as P,
  v2Space,
} from '@moment/shared';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { BackButton, BottomSheet, Button, DatePickerSheet, EmptyState, MONTH_NAMES, PageTitle, RadioRow, TextField, V2Text, v2TextStyle } from '@/components/v2';
import { setGuestMode } from '@/features/auth/guest-mode';
import { resetTo } from '@/features/auth/sign-in-flow';
import { useMyProfile } from '@/features/auth/use-session';
import { PhoneSheet } from '@/features/booking/components/phone-sheet';
import { ConfirmSheet } from '@/features/groups/components/confirm-sheet';
import { cityLabel, LocationSheet } from '@/features/profile/components/location-sheet';
import { requestAccountDeletion } from '@/features/profile/mock';
import { api } from '@/lib/api';

type Sheet = 'email' | 'phone' | 'emergency' | 'dob' | 'language' | 'city' | 'delete' | null;
type Me = NonNullable<ReturnType<typeof useMyProfile>['data']>;

/** Figma's pronoun pills; Skip clears them. A saved value outside these (e.g. "she/they") shows no pill selected. */
const PRONOUN_PILLS = [
  { label: 'He', value: 'he/him' },
  { label: 'She', value: 'she/her' },
  { label: 'They', value: 'they/them' },
  { label: 'Skip', value: '' },
];

/** The app is in English; Urdu is listed for later. */
const LANGUAGES = [
  { code: 'en', label: 'English' },
  { code: 'ur', label: 'Urdu', later: true },
];

/** "1994-03-14" -> "14 Mar 1994". */
function formatDob(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTH_NAMES[(m ?? 1) - 1]?.slice(0, 3) ?? ''} ${y}`;
}

/**
 * Personal information (2014:2617): names and pronouns (saved with Save),
 * About you (bio and home city, not in the frame: they show on Profile),
 * Contact (email, phone, emergency contact), Account (date of birth, language)
 * and Delete my account. Contact and Account rows save as you change them.
 */
export default function PersonalInfoScreen() {
  const insets = useSafeAreaInsets();
  const me = useMyProfile();
  if (!me.data) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX }]}>
        <BackButton />
        <PageTitle title="Personal information" />
        {me.isPending ? (
          <ActivityIndicator color={v2Colors.dark} />
        ) : (
          <EmptyState title="Couldn’t load your details" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void me.refetch() }} />
        )}
      </View>
    );
  }
  return <Form me={me.data} />;
}

function Form({ me }: { me: Me }) {
  const insets = useSafeAreaInsets();
  const client = useQueryClient();
  const d = me.private;
  const fallback = splitDisplayName(me.profile.display_name);
  const saved = { firstName: d?.first_name ?? fallback.firstName, lastName: d?.last_name ?? fallback.lastName, pronouns: d?.pronouns ?? '', bio: me.profile.bio ?? '' };
  const [firstName, setFirstName] = useState(saved.firstName);
  const [lastName, setLastName] = useState(saved.lastName);
  const [pronouns, setPronouns] = useState(saved.pronouns);
  const [bio, setBio] = useState(saved.bio);
  const [errors, setErrors] = useState<{ firstName?: string; lastName?: string }>({});
  const [saving, setSaving] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [deleting, setDeleting] = useState(false);

  const dirty = firstName.trim() !== saved.firstName || lastName.trim() !== saved.lastName || pronouns !== saved.pronouns || bio.trim() !== saved.bio;
  const refresh = () => client.invalidateQueries({ queryKey: ['me'] });

  const save = async () => {
    const parsed = personalDetailsSchema.safeParse({ firstName, lastName, pronouns });
    if (!parsed.success) {
      const next: typeof errors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if ((key === 'firstName' || key === 'lastName') && !next[key]) next[key] = issue.message;
      }
      setErrors(next);
      return;
    }
    setSaving(true);
    try {
      await api.profile.updateDetails(parsed.data);
      if (bio.trim() !== saved.bio) await api.profile.updateBio(bio);
      await refresh();
      showToast('Saved');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Couldn’t save your details');
    } finally {
      setSaving(false);
    }
  };

  const run = async (work: () => Promise<unknown>, done: string) => {
    setSheet(null);
    try {
      await work();
      await refresh();
      showToast(done);
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Couldn’t save that');
    }
  };

  const deleteAccount = async () => {
    setDeleting(true);
    try {
      await requestAccountDeletion({});
      await api.auth.signOut().catch(() => undefined);
      await setGuestMode(false);
      setSheet(null);
      showToast('Your account will be deleted in 30 days. Sign in before then to cancel.');
      resetTo('/onboarding');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Couldn’t request deletion');
      setDeleting(false);
    }
  };

  const contact = d?.emergency_contact_name && d.emergency_contact_phone ? d : null;
  const language = LANGUAGES.find((l) => l.code === d?.locale?.slice(0, 2)) ?? LANGUAGES[0]!;
  const hundredYearsAgo = new Date(new Date().getFullYear() - 100, 0, 1);
  const thirteenYearsAgo = new Date(new Date().getFullYear() - 13, new Date().getMonth(), new Date().getDate());

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: insets.bottom + v2Space.screenBottom }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <BackButton />
          {saving ? (
            <ActivityIndicator color={v2Colors.dark} />
          ) : (
            <Pressable onPress={() => void save()} disabled={!dirty} hitSlop={10} accessibilityRole="button" accessibilityState={{ disabled: !dirty }}>
              <V2Text variant="body14Bold" color={dirty ? 'dark' : 'muted'}>
                Save
              </V2Text>
            </Pressable>
          )}
        </View>
        <PageTitle title="Personal information" />

        <View style={styles.content}>
          <View style={styles.card}>
            <View style={styles.names}>
              <NameField label="First name" value={firstName} error={errors.firstName} onChange={(t) => (setFirstName(t), setErrors((e) => ({ ...e, firstName: undefined })))} />
              <NameField label="Last name" value={lastName} error={errors.lastName} onChange={(t) => (setLastName(t), setErrors((e) => ({ ...e, lastName: undefined })))} />
            </View>
            <View style={styles.labelled}>
              <V2Text variant="body12Bold" color="muted">
                Pronouns
              </V2Text>
              <View style={styles.pronouns} accessibilityRole="radiogroup">
                {PRONOUN_PILLS.map((p) => {
                  const on = p.value === pronouns;
                  return (
                    <Pressable
                      key={p.label}
                      onPress={() => setPronouns(p.value)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on }}
                      accessibilityLabel={p.value ? p.value : 'Skip pronouns'}
                      style={({ pressed }) => [styles.pill, { backgroundColor: on ? v2Colors.dark : v2Colors.bg }, pressed && styles.pressed]}
                    >
                      <V2Text variant="body12Bold" color={on ? 'lime' : 'dark'}>
                        {p.label}
                      </V2Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          <Section title="About you">
            <View style={styles.labelled}>
              <V2Text variant="body12Bold" color="muted">
                Bio
              </V2Text>
              <TextInput
                value={bio}
                onChangeText={setBio}
                multiline
                maxLength={LIMITS.bio}
                placeholder="A line about you, shown on your profile"
                placeholderTextColor={v2Colors.muted}
                style={[styles.field, styles.bio, v2TextStyle('body14Medium'), styles.inputText]}
                accessibilityLabel="Bio"
              />
            </View>
            <InfoRow label="Home city" value={me.profile.home_city ? cityLabel(me.profile.home_city) : 'Add your city for picks near you'} empty={!me.profile.home_city} action={me.profile.home_city ? 'Change' : 'Add'} onAction={() => setSheet('city')} />
          </Section>

          <Section title="Contact">
            <InfoRow label="Email" value={d?.email ? maskEmail(d.email) : 'Add an email for receipts'} empty={!d?.email} action={d?.email ? 'Edit' : 'Add'} onAction={() => setSheet('email')} />
            <InfoRow label="Phone" value={d?.phone ? maskPhone(d.phone) : 'Add a number for trip updates'} empty={!d?.phone} action={d?.phone ? 'Edit' : 'Add'} onAction={() => setSheet('phone')} />
            <InfoRow
              label="Emergency contact"
              value={contact ? `${contact.emergency_contact_name} (${contact.emergency_contact_relation}) · ${formatPkPhone(contact.emergency_contact_phone ?? '', 'national')}` : 'Add someone we can call'}
              empty={!contact}
              action={contact ? 'Edit' : 'Add'}
              onAction={() => setSheet('emergency')}
            />
          </Section>

          <Section title="Account">
            <InfoRow
              label="Date of birth"
              value={d?.date_of_birth ? formatDob(d.date_of_birth) : 'Add your date of birth'}
              empty={!d?.date_of_birth}
              action={d?.date_of_birth ? undefined : 'Add'}
              onAction={() => setSheet('dob')}
              hint={d?.date_of_birth ? { text: 'Need to change it?', link: 'Contact support', onPress: () => router.push('/help') } : undefined}
            />
            <InfoRow label="Language" value={language.label} action="Change" onAction={() => setSheet('language')} />
          </Section>

          <Pressable onPress={() => setSheet('delete')} accessibilityRole="button" style={({ pressed }) => [styles.card, styles.delete, pressed && styles.pressed]}>
            <V2Text variant="body15Bold" color="orangeText">
              Delete my account
            </V2Text>
          </Pressable>
        </View>
      </ScrollView>

      <EmailSheet visible={sheet === 'email'} current={d?.email ?? ''} onClose={() => setSheet(null)} />
      <PhoneSheet visible={sheet === 'phone'} title={d?.phone ? 'Change phone number' : 'Add phone number'} onClose={() => setSheet(null)} />
      <EmergencySheet
        visible={sheet === 'emergency'}
        initial={contact ? { name: contact.emergency_contact_name ?? '', relation: contact.emergency_contact_relation ?? '', phone: formatPkPhone(contact.emergency_contact_phone ?? '', 'national') } : null}
        onClose={() => setSheet(null)}
      />
      <DatePickerSheet
        visible={sheet === 'dob'}
        value={d?.date_of_birth ?? ''}
        initial={new Date(new Date().getFullYear() - 25, 0, 1)}
        minimumDate={hundredYearsAgo}
        maximumDate={thirteenYearsAgo}
        title="Date of birth"
        subtitle="Only you see this. You can set it once."
        onConfirm={(date) => void run(() => api.profile.updateDateOfBirth(date), 'Date of birth saved')}
        onClose={() => setSheet(null)}
      />
      <BottomSheet visible={sheet === 'language'} onRequestClose={() => setSheet(null)} title="Language">
        <View style={styles.sheetList}>
          {LANGUAGES.map((l) => (
            <RadioRow
              key={l.code}
              title={l.label}
              subtitle={l.later ? 'Coming later' : undefined}
              selected={l.code === language.code}
              onPress={() => (l.later ? showToast('Urdu is coming later') : void run(() => api.profile.updateLocale(l.code), `Language set to ${l.label}`))}
            />
          ))}
        </View>
      </BottomSheet>
      <LocationSheet
        visible={sheet === 'city'}
        current={me.profile.home_city}
        onPick={(city) => void run(() => api.profile.updateHomeCity(city), `Home city set to ${city}`)}
        onClose={() => setSheet(null)}
      />
      <ConfirmSheet
        visible={sheet === 'delete'}
        title="Delete your account?"
        body="We’ll delete your profile, lists and groups after 30 days. Booking and payment records are kept for tax rules. Sign in before then to cancel."
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={() => void deleteAccount()}
        onClose={() => setSheet(null)}
      />
    </KeyboardAvoidingView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.card}>
      <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
        {title}
      </V2Text>
      {children}
    </View>
  );
}

function NameField({ label, value, error, onChange }: { label: string; value: string; error?: string; onChange: (t: string) => void }) {
  return (
    <View style={[styles.labelled, styles.flex]}>
      <V2Text variant="body12Bold" color="muted">
        {label}
      </V2Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        autoCapitalize="words"
        autoCorrect={false}
        maxLength={50}
        style={[styles.field, v2TextStyle('body14Medium'), styles.inputText, error ? styles.fieldError : null]}
        accessibilityLabel={`${label}, required`}
      />
      {error ? (
        <V2Text variant="body12Medium" color="orangeText">
          {error}
        </V2Text>
      ) : null}
    </View>
  );
}

function InfoRow({
  label,
  value,
  empty,
  action,
  onAction,
  hint,
}: {
  label: string;
  value: string;
  empty?: boolean;
  action?: string;
  onAction: () => void;
  /** A line under the value with a link ("Need to change it? Contact support"). */
  hint?: { text: string; link: string; onPress: () => void };
}) {
  return (
    <View style={styles.row}>
      <View style={styles.flex}>
        <V2Text variant="body12Medium" color="muted">
          {label}
        </V2Text>
        <V2Text variant="body15Bold" color={empty ? 'muted' : 'dark'}>
          {value}
        </V2Text>
        {hint ? (
          <Pressable onPress={hint.onPress} hitSlop={8} accessibilityRole="link" accessibilityLabel={`${hint.text} ${hint.link}`}>
            <V2Text variant="body12Medium" color="muted">
              {`${hint.text} `}
              <V2Text variant="body12Bold" color="dark" style={styles.link}>
                {hint.link}
              </V2Text>
            </V2Text>
          </Pressable>
        ) : null}
      </View>
      {action ? (
        <Pressable onPress={onAction} accessibilityRole="button" accessibilityLabel={`${action} ${label.toLowerCase()}`} style={({ pressed }) => [styles.key, pressed && styles.pressed]}>
          <V2Text variant="body12Bold" color="dark">
            {action}
          </V2Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Email > Edit: Supabase emails a confirmation link to the new address. */
function EmailSheet({ visible, current, onClose }: { visible: boolean; current: string; onClose: () => void }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const send = async () => {
    const parsed = changeEmailSchema.safeParse({ email });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Enter a valid email');
    if (parsed.data.email.toLowerCase() === current.toLowerCase()) return setError('That’s already your email');
    setSending(true);
    try {
      await api.auth.changeEmail(parsed.data.email);
      setEmail('');
      onClose();
      showToast(`Check ${parsed.data.email} to confirm the change`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t change your email');
    } finally {
      setSending(false);
    }
  };
  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      title={current ? 'Change email' : 'Add email'}
      subtitle="We’ll send a link to confirm it. Your email changes once you tap it."
      footer={<Button label="Send link" onPress={() => void send()} loading={sending} disabled={!email.includes('@')} />}
    >
      <TextField
        label="New email"
        error={error}
        value={email}
        onChangeText={(t) => (setEmail(t), setError(null))}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
      />
    </BottomSheet>
  );
}

/** Emergency contact (no frame): name, relation and a +92 number. */
function EmergencySheet({ visible, initial, onClose }: { visible: boolean; initial: { name: string; relation: string; phone: string } | null; onClose: () => void }) {
  const client = useQueryClient();
  const [form, setForm] = useState(() => initial ?? { name: '', relation: '', phone: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [lastInitial, setLastInitial] = useState(initial);
  // Re-seed when the sheet opens with a different saved contact.
  if (initial !== lastInitial) {
    setLastInitial(initial);
    setForm(initial ?? { name: '', relation: '', phone: '' });
  }

  const set = (key: keyof typeof form) => (t: string) => {
    setForm((f) => ({ ...f, [key]: t }));
    setErrors((e) => ({ ...e, [key]: '' }));
  };

  const persist = async (value: Parameters<typeof api.profile.updateEmergencyContact>[0]) => {
    setSaving(true);
    try {
      await api.profile.updateEmergencyContact(value);
      await client.invalidateQueries({ queryKey: ['me'] });
      onClose();
      showToast(value ? 'Emergency contact saved' : 'Emergency contact removed');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Couldn’t save the contact');
    } finally {
      setSaving(false);
    }
  };

  const save = () => {
    const parsed = emergencyContactSchema.safeParse(form);
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const i of parsed.error.issues) next[String(i.path[0])] ??= i.message;
      return setErrors(next);
    }
    void persist(parsed.data);
  };

  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      title="Emergency contact"
      subtitle="We only call them if something goes wrong on a booking."
      footer={<Button label="Save" onPress={save} loading={saving} disabled={!form.name.trim() || !form.phone.trim()} />}
    >
      <View style={styles.sheetList}>
        <TextField label="Name" value={form.name} onChangeText={set('name')} error={errors.name || null} autoCapitalize="words" autoCorrect={false} />
        <TextField label="Relation" placeholder="e.g. Sister, Father, Friend" value={form.relation} onChangeText={set('relation')} error={errors.relation || null} autoCapitalize="words" />
        <TextField label="Phone number" placeholder="0300 1234567" value={form.phone} onChangeText={(t) => set('phone')(formatPkPhoneInput(t))} error={errors.phone || null} keyboardType="phone-pad" />
        {initial ? <Button label="Remove contact" variant="danger" onPress={() => void persist(null)} /> : null}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pressed: { opacity: v2Opacity.pressed },
  flex: { flex: 1, gap: v2Space.lineGap },
  content: { gap: A.cardGap },
  card: { gap: A.cardGap, padding: A.cardPadding, borderRadius: A.cardRadius, backgroundColor: v2Colors.card },
  names: { flexDirection: 'row', gap: P.namesGap, alignItems: 'flex-start' },
  labelled: { gap: P.labelGap },
  inputText: { color: v2Colors.dark },
  field: { minHeight: P.field, paddingHorizontal: P.fieldX, borderRadius: P.fieldRadius, backgroundColor: v2Colors.bg },
  fieldError: { borderWidth: 1, borderColor: v2Colors.orangeText },
  bio: { minHeight: P.bio, paddingVertical: P.bioY, textAlignVertical: 'top' },
  pronouns: { flexDirection: 'row', flexWrap: 'wrap', gap: P.pronounGap },
  pill: { paddingHorizontal: A.pillX, paddingVertical: A.pillY, borderRadius: A.pillRadius },
  row: { flexDirection: 'row', alignItems: 'center', gap: A.cardGap, paddingVertical: P.rowY },
  key: { paddingHorizontal: P.keyX, paddingVertical: P.keyY, borderRadius: P.keyRadius, backgroundColor: v2Colors.bg },
  delete: { alignItems: 'center' },
  link: { textDecorationLine: 'underline' },
  sheetList: { gap: v2Space.stack },
});
