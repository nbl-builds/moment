import { v2Sizes, v2Space } from '@moment/shared';
import { useState, type ReactNode } from 'react';
import { Redirect } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import {
  BackButton,
  Button,
  Card,
  DarkCard,
  EmptyState,
  ListCard,
  ListRow,
  ListRowTile,
  PageTitle,
  Pill,
  Screen,
  V2Text,
  type PillVariant,
  type V2ButtonVariant,
} from '@/components/v2';
import { Batch2Overlays, Batch2Sections, type DevOverlay } from '@/features/dev/components-batch-2';

/**
 * TEMPORARY dev screen (mobile v2, Phase 1): every v2 shared component in every
 * variant and state, to check on a phone. Reached from the "Components" pill
 * (development bundles only). Delete it and the pill when Phase 1 is done.
 * The page itself is a v2 `Screen`.
 */

const BUTTON_VARIANTS: V2ButtonVariant[] = ['dark', 'lime', 'white', 'danger', 'ghost'];
const PILL_VARIANTS: { variant: PillVariant; label: string }[] = [
  { variant: 'limeSoft', label: 'Confirmed' },
  { variant: 'orangeSoft', label: 'Pending' },
  { variant: 'dark', label: 'Checked in' },
  { variant: 'lime', label: '★ 4.8' },
];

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

/** Development builds only: release builds (staging, production) send the route Home. */
export default function DevComponentsRoute() {
  if (!__DEV__) return <Redirect href="/home" />;
  return <DevComponentsScreen />;
}

function DevComponentsScreen() {
  const [loading, setLoading] = useState(false);
  const [taps, setTaps] = useState(0);
  const [overlay, setOverlay] = useState<DevOverlay>('none');
  const tap = () => setTaps((n) => n + 1);

  return (
    <View style={styles.fill}>
      <Screen bottomInset={overlay === 'actionBar' ? v2Sizes.stickyBarSpace : 0}>
        <BackButton />
        <PageTitle title="Components" subtitle="Every v2 shared component. Temporary dev screen." />

        <Section title="Page title" note="H2, optional Medium 14 subtitle. Below: without a subtitle.">
          <PageTitle title="Payment methods" belowBackButton={false} style={styles.flush} />
        </Section>

        <Section title="Card" note="White, radius 22, padding 16. Large: radius 24.">
          <Card>
            <V2Text variant="body16Bold">Services</V2Text>
            <V2Text variant="body14Medium" color="muted">
              Stylish haircut · 45 min
            </V2Text>
          </Card>
          <Card size="large">
            <V2Text variant="body16Bold">Large card</V2Text>
            <V2Text variant="body14Medium" color="muted">
              Empty states and the payment card visual.
            </V2Text>
          </Card>
          <Card onPress={tap} accessibilityLabel="Pressable card">
            <V2Text variant="body16Bold">Pressable card</V2Text>
            <V2Text variant="body14Medium" color="muted">
              Tap me. Taps so far: {taps}
            </V2Text>
          </Card>
        </Section>

        <Section title="Dark card" note="Hero card for the main thing on a screen.">
          <DarkCard>
            <View style={styles.rowBetween}>
              <View style={styles.flex}>
                <V2Text variant="body16Bold" color="textOnDark">
                  Vertex Med Spa
                </V2Text>
                <V2Text variant="body12Medium" color="mutedOnDark">
                  F-7 Markaz · 2.4 km away
                </V2Text>
              </View>
              <Pill label="★ 4.8" variant="lime" />
            </View>
          </DarkCard>
          <DarkCard size="large" onPress={tap} accessibilityLabel="Pressable dark card">
            <V2Text variant="body16Bold" color="textOnDark">
              Pressable, large
            </V2Text>
            <V2Text variant="body12Medium" color="mutedOnDark">
              Radius 24
            </V2Text>
          </DarkCard>
        </Section>

        <Section title="Button: rounded, large" note="56 tall, radius 16, full width.">
          {BUTTON_VARIANTS.map((v) => (
            <Button key={v} label={`${v[0]?.toUpperCase()}${v.slice(1)}`} variant={v} onPress={tap} />
          ))}
        </Section>

        <Section title="Button: pill" note="Onboarding call to action: fully round, 40 side padding, hugs its label.">
          <View style={styles.wrap}>
            {BUTTON_VARIANTS.map((v) => (
              <Button key={v} label="Next" variant={v} shape="pill" onPress={tap} />
            ))}
          </View>
        </Section>

        <Section title="Button: compact" note="52 tall, side by side (Reschedule / Cancel booking).">
          <View style={styles.pair}>
            <Button label="Reschedule" variant="white" size="compact" style={styles.flex} onPress={tap} />
            <Button label="Cancel booking" variant="danger" size="compact" style={styles.flex} onPress={tap} />
          </View>
        </Section>

        <Section title="Button: small" note="Bar button: 12 / 20 padding, radius 14, Bold 14.">
          <DarkCard>
            <View style={styles.rowBetween}>
              <View>
                <V2Text variant="body12Medium" color="mutedOnDark">
                  Total
                </V2Text>
                <V2Text variant="body16Bold" color="textOnDark">
                  Rs 5,474
                </V2Text>
              </View>
              <Button label="Confirm and pay" variant="lime" size="small" onPress={tap} />
            </View>
          </DarkCard>
          <View style={styles.wrap}>
            {BUTTON_VARIANTS.map((v) => (
              <Button key={v} label={v} variant={v} size="small" onPress={tap} />
            ))}
          </View>
        </Section>

        <Section title="Button: states" note="Loading keeps the button size. Disabled is 40% opacity and ignores taps.">
          <Button label={loading ? 'Stop loading' : 'Tap to load the buttons below'} variant="white" onPress={() => setLoading((l) => !l)} />
          <Button label="Dark" variant="dark" loading={loading} onPress={tap} />
          <Button label="Lime" variant="lime" loading={loading} onPress={tap} />
          <Button label="Next" variant="dark" shape="pill" loading={loading} onPress={tap} />
          <Button label="Disabled dark" variant="dark" disabled onPress={tap} />
          <Button label="Disabled lime" variant="lime" disabled onPress={tap} />
          <Button label="Disabled white" variant="white" disabled onPress={tap} />
          <V2Text variant="body12Medium" color="muted">
            Button taps so far: {taps}
          </V2Text>
        </Section>

        <Section title="Pill" note="Bold 12, 10 / 5 padding, radius 20.">
          <View style={styles.wrap}>
            {PILL_VARIANTS.map((p) => (
              <Pill key={p.variant} label={p.label} variant={p.variant} />
            ))}
          </View>
          <DarkCard>
            <View style={styles.wrap}>
              {PILL_VARIANTS.map((p) => (
                <Pill key={p.variant} label={p.label} variant={p.variant} />
              ))}
            </View>
          </DarkCard>
        </Section>

        <Section title="List row" note="Inside a list card (8 / 6 padding). Bold 15 title, Medium 12 subtitle.">
          <ListCard>
            <ListRow
              leading={<ListRowTile label="VISA" />}
              title="Visa ending 1289"
              subtitle="Expires 03/28"
              trailing={
                <V2Text variant="body16Bold" color="muted">
                  ⋯
                </V2Text>
              }
            />
            <ListRow leading={<ListRowTile label="JAZZ" />} title="JazzCash" subtitle="0300 ••• 4421" trailing={<Pill label="Default" variant="lime" />} />
            <ListRow leading={<ListRowTile label="MC" dark />} title="Mastercard ···· 6497" onPress={tap} chevron />
            <ListRow title="Phone number" subtitle="For updates about your booking" trailing={<Pill label="✓ Added" variant="limeSoft" />} />
            <ListRow title="Profile photo" subtitle="So the provider knows who's coming" trailing={<Pill label="Add" variant="dark" />} />
          </ListCard>
          <Card padding={0}>
            <ListRow title="Need help?" subtitle="Moment support is here 24/7" chevron onPress={tap} style={styles.supportRow} />
          </Card>
        </Section>

        <Section title="Empty state" note="White card, radius 24, centred H3 title.">
          <EmptyState
            title="No bookings yet"
            body="When you book a shop, a solo pro or a group trip, it shows up here."
            action={{ label: 'Find something to book', onPress: tap }}
          />
          <EmptyState title="Nothing saved yet" body="Without an action button." />
        </Section>

        <Batch2Sections open={setOverlay} />
      </Screen>
      <Batch2Overlays overlay={overlay} close={() => setOverlay('none')} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  section: { marginTop: v2Space.titleBottom, gap: v2Space.lineGap },
  sectionBody: { marginTop: v2Space.stack, gap: v2Space.stack },
  flush: { marginBottom: 0 },
  flex: { flex: 1 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: v2Space.rowGap },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: v2Space.cardGap },
  pair: { flexDirection: 'row', gap: v2Space.cardGap },
  supportRow: { paddingHorizontal: v2Space.bannerX, paddingVertical: v2Space.bannerY },
});
