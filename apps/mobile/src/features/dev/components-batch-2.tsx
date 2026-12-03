import { v2Colors, v2Opacity, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  AvatarStack,
  BottomBar,
  BottomSheet,
  Button,
  Card,
  Checkbox,
  CheckRow,
  DarkCard,
  GroupBar,
  ListRowTile,
  OtpBoxes,
  PhotoCard,
  ProgressBar,
  RadioRow,
  SegmentedControl,
  StepProgress,
  StickyActionBar,
  TextField,
  Toggle,
  V2Text,
  type AvatarPerson,
  type BottomTab,
  type GroupTab,
} from '@/components/v2';

/**
 * TEMPORARY (mobile v2, Phase 1): batch 2 demos for the Components dev screen.
 * Delete with app/dev/components.tsx.
 */

export type DevOverlay = 'none' | 'guests' | 'language' | 'payment' | 'actionBar';

const HIKERS = require('../../../assets/images/groups/hikers.png');
const JEEP = require('../../../assets/images/groups/jeep.jpg');
const FACES = [
  require('../../../assets/images/groups/ellipse50.png'),
  require('../../../assets/images/groups/ellipse51.png'),
  require('../../../assets/images/groups/ellipse52.png'),
  require('../../../assets/images/groups/ellipse54.png'),
  require('../../../assets/images/groups/ellipse56.png'),
];
const NAMES = ['Ayesha', 'Hamza', 'Sana', 'Bilal', 'Zara', 'Omar', 'Hira', 'Usman', 'Fatima'];
const people = (n: number, photos = true): AvatarPerson[] =>
  NAMES.slice(0, n).map((name, i) => ({
    id: name,
    name,
    photo: photos ? (FACES[i % FACES.length] ?? null) : null,
  }));

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <V2Text variant="h4" color="dark">
        {title}
      </V2Text>
      {note ? (
        <V2Text variant="body12Medium" color="muted">
          {note}
        </V2Text>
      ) : null}
      <View style={styles.sectionBody}>{children}</View>
    </View>
  );
}

const PASSWORD_RULES = [(p: string) => p.length >= 8, (p: string) => /[A-Z]/.test(p), (p: string) => /\d/.test(p), (p: string) => /[^A-Za-z0-9]/.test(p)];

export function Batch2Sections({ open }: { open: (o: DevOverlay) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [wrongCode, setWrongCode] = useState('4821');
  const [toggles, setToggles] = useState({ profile: true, phone: false });
  const [checks, setChecks] = useState({
    deals: false,
    md: true,
    lgA: true,
    lgB: false,
  });
  const [segment, setSegment] = useState<'upcoming' | 'past' | 'cancelled'>('upcoming');
  const [offers, setOffers] = useState<'coupons' | 'referrals'>('coupons');
  const [progress, setProgress] = useState(0.6);
  const [bottomTab, setBottomTab] = useState<BottomTab>('home');
  const [groupTab, setGroupTab] = useState<GroupTab>('forYou');
  const strength = PASSWORD_RULES.filter((rule) => rule(password)).length;

  return (
    <>
      <V2Text variant="h3" color="dark" style={styles.batch}>
        Batch 2
      </V2Text>

      <Section title="Text field" note="56 tall, radius 16. Tap to see the dark focus border.">
        <TextField label="Email" placeholder="you@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
        <TextField
          label="Password"
          placeholder="At least 8 characters"
          value={password}
          onChangeText={setPassword}
          password
          strength={strength}
          helperText="Use 8+ characters with a capital, a number and a symbol."
        />
        <TextField label="Email (error)" value="ayesha@" error="Enter a valid email address." onChangeText={() => undefined} />
        <Card>
          <TextField label="On a white card" placeholder="Group name" fill="bg" />
        </Card>
        <TextField label="On the grey page" placeholder="Group name" fill="card" />
      </Section>

      <Section title="OTP boxes" note="64 tall, radius 16. Empty grey, active dark border, filled soft lime, error orange.">
        <OtpBoxes value={code} onChangeText={setCode} autoFocus={false} />
        <OtpBoxes value={wrongCode} onChangeText={setWrongCode} error="Wrong code. Check it and try again." autoFocus={false} />
      </Section>

      <Section title="Toggle" note="52 x 32. Off: grey track, white knob. On: dark track, lime knob.">
        <Card>
          <ToggleRow
            title="Show my profile to group members"
            subtitle="They see your name and badge"
            value={toggles.profile}
            onChange={(v) => setToggles((t) => ({ ...t, profile: v }))}
          />
          <ToggleRow
            title="Hide my phone number"
            subtitle="Hosts still see it after you book"
            value={toggles.phone}
            onChange={(v) => setToggles((t) => ({ ...t, phone: v }))}
          />
          <ToggleRow title="Disabled" subtitle="Cannot be changed" value={false} onChange={() => undefined} disabled />
        </Card>
      </Section>

      <Section title="Checkbox" note="sm 22 (forms), md 24 (option lists), lg 26 (checklists). Option rows below.">
        <Checkbox
          checked={checks.deals}
          onChange={(v) => setChecks((c) => ({ ...c, deals: v }))}
          label="Send me deals and offers. You can turn this off any time."
        />
        <View style={styles.wrap}>
          <Checkbox size="md" checked={checks.md} onChange={(v) => setChecks((c) => ({ ...c, md: v }))} accessibilityLabel="Medium checkbox" />
          <Checkbox size="lg" checked={checks.lgA} onChange={(v) => setChecks((c) => ({ ...c, lgA: v }))} accessibilityLabel="Checklist checkbox A" />
          <Checkbox size="lg" checked={checks.lgB} onChange={(v) => setChecks((c) => ({ ...c, lgB: v }))} accessibilityLabel="Checklist checkbox B" />
        </View>
        <Card>
          <CheckRow label="English" checked={checks.md} onPress={() => setChecks((c) => ({ ...c, md: !c.md }))} />
          <CheckRow label="Urdu" checked={checks.deals} onPress={() => setChecks((c) => ({ ...c, deals: !c.deals }))} />
        </Card>
      </Section>

      <Section title="Radio row" note="Radius 18. Selected rows turn dark; the radio is lime with a dark dot.">
        <PaymentRadios />
      </Section>

      <Section title="Segmented control" note="52 tall, radius 26. Light (Bookings, Groups) and dark (Offers).">
        <SegmentedControl
          options={[
            { value: 'upcoming', label: 'Upcoming' },
            { value: 'past', label: 'Past' },
            { value: 'cancelled', label: 'Cancelled' },
          ]}
          value={segment}
          onChange={setSegment}
        />
        <SegmentedControl
          tone="dark"
          options={[
            { value: 'coupons', label: 'Coupons' },
            { value: 'referrals', label: 'Referrals' },
          ]}
          value={offers}
          onChange={setOffers}
        />
      </Section>

      <Section title="Progress" note="Continuous 8 tall (light and on dark), stepped 6 tall. Tap the button to change.">
        <ProgressBar value={progress} accessibilityLabel="Plan ready" />
        <DarkCard>
          <V2Text variant="body14Bold" color="textOnDark">
            {Math.round(progress * 100)}% done
          </V2Text>
          <ProgressBar value={progress} tone="onDark" accessibilityLabel="Checklist" />
        </DarkCard>
        <StepProgress steps={3} done={1} captionLeft="Step 1 of 3" />
        <StepProgress steps={4} done={1} partial={progress} captionLeft="Setting · 14 of 40" captionRight="About 4 min left" />
        <Button label="Change progress" variant="white" size="compact" onPress={() => setProgress((p) => (p >= 1 ? 0 : Math.round((p + 0.2) * 10) / 10))} />
      </Section>

      <Section title="Bottom sheet" note="White, radius 28, grab handle, 50% overlay. Swipe down, tap outside or press back to close.">
        <Button label="Open: Guests (with stepper rows)" variant="dark" onPress={() => open('guests')} />
        <Button label="Open: Language (check rows)" variant="white" onPress={() => open('language')} />
        <Button label="Open: Payment method (radio rows)" variant="white" onPress={() => open('payment')} />
      </Section>

      <Section title="Sticky action bar" note="Dark bar with a lime button and a fade above, pinned to the bottom.">
        <Button label="Show the sticky action bar" variant="dark" onPress={() => open('actionBar')} />
      </Section>

      <Section title="Photo card" note="Radius 24, dark scrim, pill top-left, text bottom-left.">
        <PhotoCard
          image={HIKERS}
          title="Fairy Meadows, 4 days"
          subtitle="Northern Treks · Tour company"
          price="Rs 38,000 / person"
          pill={{ label: '6 seats left' }}
          width="100%"
          onPress={() => undefined}
        />
        <PhotoCard
          image={JEEP}
          title="Weekend Hikers"
          subtitle="Trip crew · Private"
          size="hero"
          width="100%"
          height={196}
          pill={{ label: 'Planning now', variant: 'limeSoft' }}
        />
      </Section>

      <Section title="Avatar stack" note="sm 22, md 28, lg 30, with a lime +N and a caption.">
        <Card>
          <AvatarStack people={people(9)} size="sm" caption="9 members" />
          <AvatarStack people={people(6)} size="md" caption="6 going" />
          <AvatarStack people={people(3)} size="lg" />
          <AvatarStack people={people(5, false)} size="md" caption="No photos: initials" />
        </Card>
        <DarkCard>
          <AvatarStack people={people(7)} size="md" on="dark" caption="7 members" />
        </DarkCard>
      </Section>

      <Section title="Nav: bottom bar" note="Not wired into the app yet (Phase 2). Tap the tabs.">
        <View style={styles.navFrame}>
          <BottomBar active={bottomTab} onSelect={setBottomTab} />
        </View>
      </Section>

      <Section title="Nav: group bar" note="Dark bar inside a group. Tap the tabs.">
        <View style={styles.navFrame}>
          <GroupBar active={groupTab} onSelect={setGroupTab} />
        </View>
      </Section>
    </>
  );
}

function ToggleRow({
  title,
  subtitle,
  value,
  onChange,
  disabled,
}: {
  title: string;
  subtitle: string;
  value: boolean;
  onChange: (v: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.toggleRow}>
      <View style={styles.flex}>
        <V2Text variant="body15Bold" color="dark">
          {title}
        </V2Text>
        <V2Text variant="body12Medium" color="muted">
          {subtitle}
        </V2Text>
      </View>
      <Toggle value={value} onChange={onChange} accessibilityLabel={title} disabled={disabled} />
    </View>
  );
}

const METHODS = [
  {
    id: 'mc',
    tile: 'MC',
    title: 'Mastercard ···· 6497',
    subtitle: 'Expires 09/27',
  },
  { id: 'jazz', tile: 'JAZZ', title: 'JazzCash', subtitle: '0300 ••• 4421' },
  {
    id: 'wallet',
    tile: 'MOME',
    title: 'Moment wallet',
    subtitle: 'Rs 50,050 available',
  },
];

function PaymentRadios() {
  const [method, setMethod] = useState('mc');
  return (
    <View style={styles.stack}>
      {METHODS.map((m) => (
        <RadioRow
          key={m.id}
          title={m.title}
          subtitle={m.subtitle}
          selected={method === m.id}
          onPress={() => setMethod(m.id)}
          leading={(selected) => <ListRowTile label={m.tile} lime={selected} />}
        />
      ))}
    </View>
  );
}

function Stepper({ label, note, value, min = 0, onChange }: { label: string; note: string; value: number; min?: number; onChange: (v: number) => void }) {
  return (
    <View style={styles.stepperRow}>
      <View style={styles.flex}>
        <V2Text variant="body15Bold" color="dark">
          {label}
        </V2Text>
        <V2Text variant="body12Medium" color="muted">
          {note}
        </V2Text>
      </View>
      <View style={styles.stepper}>
        <StepperButton glyph="–" disabled={value <= min} onPress={() => onChange(value - 1)} accessibilityLabel={`Fewer ${label}`} />
        <V2Text variant="body16Bold" color="dark">
          {value}
        </V2Text>
        <StepperButton glyph="+" onPress={() => onChange(value + 1)} accessibilityLabel={`More ${label}`} />
      </View>
    </View>
  );
}

/** Guests sheet stepper button (1994:3987): 40pt dark circle with a lime glyph; disabled is white with a grey ring. */
function StepperButton({
  glyph,
  onPress,
  disabled,
  accessibilityLabel,
}: {
  glyph: string;
  onPress: () => void;
  disabled?: boolean;
  accessibilityLabel: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.stepperButton, disabled && styles.stepperButtonOff, pressed && styles.pressed]}
    >
      <V2Text variant="body16Bold" color={disabled ? 'mutedOnDark' : 'lime'}>
        {glyph}
      </V2Text>
    </Pressable>
  );
}

const LANGUAGES = ['English', 'Urdu', 'Arabic', 'Punjabi', 'Pashto'];

export function Batch2Overlays({ overlay, close }: { overlay: DevOverlay; close: () => void }) {
  const [guests, setGuests] = useState({ adults: 2, children: 1, infants: 0 });
  const [languages, setLanguages] = useState<string[]>(['English', 'Urdu']);
  const total = guests.adults + guests.children + guests.infants;

  return (
    <>
      <BottomSheet
        visible={overlay === 'guests'}
        onRequestClose={close}
        title="Guests"
        subtitle="Who is coming?"
        footer={<Button label={`Save · ${total} guests`} onPress={close} />}
      >
        <Stepper label="Adults" note="Ages 13 or above" value={guests.adults} min={1} onChange={(v) => setGuests((g) => ({ ...g, adults: v }))} />
        <Stepper label="Children" note="Ages 2 to 12" value={guests.children} onChange={(v) => setGuests((g) => ({ ...g, children: v }))} />
        <Stepper label="Infants" note="Under 2" value={guests.infants} onChange={(v) => setGuests((g) => ({ ...g, infants: v }))} />
      </BottomSheet>

      <BottomSheet
        visible={overlay === 'language'}
        onRequestClose={close}
        title="Language"
        subtitle="Pick one or more"
        footer={<Button label="Done" onPress={close} />}
      >
        {LANGUAGES.map((l) => (
          <CheckRow
            key={l}
            label={l}
            checked={languages.includes(l)}
            onPress={() => setLanguages((ls) => (ls.includes(l) ? ls.filter((x) => x !== l) : [...ls, l]))}
          />
        ))}
      </BottomSheet>

      <BottomSheet visible={overlay === 'payment'} onRequestClose={close} title="Payment method" footer={<Button label="Use this method" onPress={close} />}>
        <PaymentRadios />
      </BottomSheet>

      {overlay === 'actionBar' ? <StickyActionBar label="Total" value="Rs 5,474" action={{ label: 'Hide bar', onPress: close }} /> : null}
    </>
  );
}

const styles = StyleSheet.create({
  batch: { marginTop: v2Space.titleBottom * 2 },
  section: { marginTop: v2Space.titleBottom, gap: v2Space.lineGap },
  sectionBody: { marginTop: v2Space.stack, gap: v2Space.stack },
  wrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: v2Space.stack,
    alignItems: 'center',
  },
  stack: { gap: v2Space.cardGap },
  flex: { flex: 1, gap: v2Space.lineGap },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.rowGap,
    paddingVertical: v2Space.toggleRowY,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.rowGap,
    paddingHorizontal: v2Space.bannerX,
    paddingVertical: v2Space.bannerY,
    borderRadius: v2Radii.row,
    backgroundColor: v2Colors.bg,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.stepperGap,
  },
  stepperButton: {
    width: v2Sizes.stepperButton,
    height: v2Sizes.stepperButton,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperButtonOff: {
    backgroundColor: v2Colors.card,
    borderWidth: v2Sizes.divider,
    borderColor: v2Colors.disabledBorder,
  },
  pressed: { opacity: v2Opacity.pressed },
  navFrame: { borderRadius: v2Radii.card, overflow: 'hidden' },
});
