import { v2Colors, v2GroupPlans, v2Opacity, v2Radii } from '@moment/shared';
import { Image, type ImageSource } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BackButton, CheckboxBox, Pill, ProgressBar, V2Text, type AvatarPerson, type PillVariant } from '@/components/v2';
import type { PlanStep } from '../labels';

const P = v2GroupPlans;

/** Page header: back on the left, an optional dark 44pt "+" on the right (Plans 1973:4017). */
export function PlanHeader({ onAdd, addLabel, onBack }: { onAdd?: () => void; addLabel?: string; onBack?: () => void }) {
  return (
    <View style={styles.header}>
      <BackButton onPress={onBack} />
      {onAdd ? (
        <Pressable onPress={onAdd} accessibilityRole="button" accessibilityLabel={addLabel} style={({ pressed }) => [styles.add, pressed && styles.pressed]}>
          <V2Text variant="h3" color="lime">
            +
          </V2Text>
        </Pressable>
      ) : null}
    </View>
  );
}

/** Plan card (Plans 1973:4017): 96pt photo with the kind pill, title with "60% ready", meta, progress and status pills. */
export function PlanCard({
  title,
  kind,
  photo,
  ready,
  meta,
  pills,
  onPress,
}: {
  title: string;
  kind: string;
  photo: ImageSource | null;
  ready: number;
  meta: string;
  pills: { label: string; variant: PillVariant }[];
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[title, `${ready}% ready`, meta, ...pills.map((p) => p.label)].join(', ')}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.cardPhoto}>
        {photo ? <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
        <Pill label={kind} variant="card" style={styles.kindPill} />
      </View>
      <View style={styles.cardBody}>
        <View style={styles.row}>
          <V2Text variant="body16Bold" color="dark" numberOfLines={1} style={styles.flex}>
            {title}
          </V2Text>
          <V2Text variant="body12Bold" color="dark">
            {`${ready}% ready`}
          </V2Text>
        </View>
        <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
          {meta}
        </V2Text>
        <ProgressBar value={ready / 100} />
        <View style={styles.pills}>
          {pills.map((p) => (
            <Pill key={p.label} label={p.label} variant={p.variant} />
          ))}
        </View>
      </View>
    </Pressable>
  );
}

/** Past plan row: 48pt photo, title, "Completed in May · 4 went" and a "Done" pill. */
export function PastPlanRow({ title, line, photo, pill, onPress }: { title: string; line: string; photo: ImageSource | null; pill: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}, ${line}, ${pill}`} style={({ pressed }) => [styles.past, pressed && styles.pressed]}>
      <View style={styles.pastPhoto}>{photo ? <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}</View>
      <View style={styles.lines}>
        <V2Text variant="body14Bold" color="dark" numberOfLines={1}>
          {title}
        </V2Text>
        <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
          {line}
        </V2Text>
      </View>
      <Pill label={pill} variant="bg" />
    </Pressable>
  );
}

/** Dark summary card: "Plan is 60% ready · 3 steps", "5 of 9 packed · Leaving in 3 days", with a lime bar. */
export function DarkProgressCard({ title, aside, value, children }: { title: string; aside: string; value: number; children?: ReactNode }) {
  return (
    <View style={styles.dark}>
      <View style={styles.row}>
        <V2Text variant="body16Bold" color="textOnDark" numberOfLines={1} style={styles.flex}>
          {title}
        </V2Text>
        <V2Text variant="body12Bold" color="mutedOnDark">
          {aside}
        </V2Text>
      </View>
      {children}
      <ProgressBar value={value} tone="onDark" accessibilityLabel={title} />
    </View>
  );
}

/** Step card (Plan detail): numbered circle (lime ✓ when done), title and status, and a key on the right. */
export function StepCard({ step, index, onPress }: { step: PlanStep; index: number; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[step.title, step.subtitle, step.done ? 'done' : null, step.action?.label].filter(Boolean).join(', ')}
      style={({ pressed }) => [styles.step, pressed && styles.pressed]}
    >
      <View style={[styles.stepCircle, step.done && styles.stepDone]}>
        <V2Text variant="body14Bold" color="dark">
          {step.done ? '✓' : String(index + 1)}
        </V2Text>
      </View>
      <View style={styles.lines}>
        <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
          {step.title}
        </V2Text>
        <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
          {step.subtitle}
        </V2Text>
      </View>
      {step.action ? (
        <View style={[styles.key, step.action.primary ? styles.keyPrimary : styles.keyPlain]}>
          <V2Text variant="body12Bold" color={step.action.primary ? 'lime' : 'dark'}>
            {step.action.label}
          </V2Text>
        </View>
      ) : null}
    </Pressable>
  );
}

/** A checkbox line in "Your tasks" (Plan detail). */
export function TaskCheck({ label, done, onToggle }: { label: string; done: boolean; onToggle: () => void }) {
  return (
    <Pressable
      onPress={onToggle}
      hitSlop={4}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: done }}
      style={({ pressed }) => [styles.taskCheck, pressed && styles.pressed]}
    >
      <CheckboxBox checked={done} size="lg" />
      <V2Text variant={done ? 'body14Medium' : 'body14SemiBold'} color={done ? 'muted' : 'dark'} style={styles.flex} numberOfLines={2}>
        {label}
      </V2Text>
    </Pressable>
  );
}

/** Small round face; grey fill when there is no photo. */
export function Face({ person, size, style }: { person: AvatarPerson | null; size: number; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ width: size, height: size, borderRadius: size / 2 }, styles.face, style]} accessibilityLabel={person?.name}>
      {person?.photo ? (
        <Image source={person.photo} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : person ? (
        <V2Text variant="body12Bold" color="dark">
          {person.name.charAt(0).toUpperCase()}
        </V2Text>
      ) : null}
    </View>
  );
}

/** Small key on a row: "Nudge" (grey), "Assign" (lime). */
export function SmallKey({ label, tone, onPress, accessibilityLabel }: { label: string; tone: 'bg' | 'lime'; onPress: () => void; accessibilityLabel?: string }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [styles.small, { backgroundColor: v2Colors[tone] }, pressed && styles.pressed]}
    >
      <V2Text variant="body12Bold" color="dark">
        {label}
      </V2Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: v2Opacity.pressed },
  row: { flexDirection: 'row', alignItems: 'center', gap: P.stepGap },
  lines: { flex: 1, gap: P.lineGap },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  add: { width: P.addButton, height: P.addButton, borderRadius: v2Radii.round, backgroundColor: v2Colors.dark, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: P.cardRadius, overflow: 'hidden', backgroundColor: v2Colors.card },
  cardPhoto: { height: P.cardPhoto, backgroundColor: v2Colors.darkRaised },
  kindPill: { position: 'absolute', top: P.cardPillInset, left: P.cardPillInset },
  cardBody: { padding: P.cardPadding, gap: P.cardGap },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: P.pillGap },
  past: { flexDirection: 'row', alignItems: 'center', gap: P.pastGap, padding: P.pastPadding, borderRadius: P.pastRadius, backgroundColor: v2Colors.card },
  pastPhoto: { width: P.pastPhoto, height: P.pastPhoto, borderRadius: P.pastPhotoRadius, overflow: 'hidden', backgroundColor: v2Colors.bg },
  dark: { borderRadius: P.darkRadius, padding: P.darkPadding, gap: P.darkGap, backgroundColor: v2Colors.dark },
  step: { flexDirection: 'row', alignItems: 'center', gap: P.stepGap, padding: P.stepPadding, borderRadius: P.stepRadius, backgroundColor: v2Colors.card },
  stepCircle: { width: P.stepCircle, height: P.stepCircle, borderRadius: P.stepCircle / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: v2Colors.bg },
  stepDone: { backgroundColor: v2Colors.lime },
  key: { paddingHorizontal: P.keyX, paddingVertical: P.keyY, borderRadius: P.keyRadius },
  keyPrimary: { backgroundColor: v2Colors.dark },
  keyPlain: { backgroundColor: v2Colors.bg },
  taskCheck: { flexDirection: 'row', alignItems: 'center', gap: P.stepGap },
  face: { overflow: 'hidden', backgroundColor: v2Colors.bg, alignItems: 'center', justifyContent: 'center' },
  small: { paddingHorizontal: P.nudgeX, paddingVertical: P.nudgeY, borderRadius: P.nudgeRadius },
});
