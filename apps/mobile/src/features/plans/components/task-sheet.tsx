import { addDaysToLocalDate, toLocalDate, v2Colors, v2GroupPlans, v2Opacity, v2Radii, v2Sizes } from '@moment/shared';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { BottomSheet, Button, Chip, MONTH_NAMES, MonthCalendar, TextField, V2Text } from '@/components/v2';
import { firstName } from '@/features/groups/labels';
import { shortDate } from '../labels';

const P = v2GroupPlans;

export interface TaskDraft {
  title: string;
  assigneeId: string | null;
  dueOn: string | null;
}

/**
 * "+ Add task" (title, who does it, when) and a task's options (who does it,
 * when, delete). Due dates are presets around the plan's first day or any day
 * from "Pick a date"; the assignee gets a reminder at 9 AM that day.
 */
export function TaskSheet({
  visible,
  mode,
  value,
  people,
  me,
  startDate,
  busy,
  onSave,
  onDelete,
  onTestReminder,
  onClose,
}: {
  visible: boolean;
  mode: 'add' | 'edit';
  value: TaskDraft;
  people: { id: string; name: string }[];
  me: string | undefined;
  startDate: string | null;
  busy?: boolean;
  onSave: (task: TaskDraft) => void;
  onDelete?: () => void;
  /** Dev builds: "Test reminder in 5 seconds". */
  onTestReminder?: () => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState<TaskDraft>(value);
  const [calendar, setCalendar] = useState(false);
  const [month, setMonth] = useState(() => new Date());
  const [today] = useState(() => toLocalDate(Date.now()));
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setDraft(value);
      setCalendar(false);
    }
  }
  const presets = new Set<string | null>([null]);

  const dueChoices: { label: string; value: string | null }[] = [{ label: 'No date', value: null }];
  if (startDate) {
    dueChoices.push(
      { label: `2 days before (${shortDate(addDaysToLocalDate(startDate, -2))})`, value: addDaysToLocalDate(startDate, -2) },
      { label: `Day before (${shortDate(addDaysToLocalDate(startDate, -1))})`, value: addDaysToLocalDate(startDate, -1) },
      { label: `On the day (${shortDate(startDate)})`, value: startDate },
    );
  }
  dueChoices.forEach((c) => presets.add(c.value));
  const custom = draft.dueOn && !presets.has(draft.dueOn) ? draft.dueOn : null;
  const shiftMonth = (by: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + by, 1, 12));
  const thisMonth = new Date(`${today}T12:00:00`);
  const atFirstMonth = month.getFullYear() === thisMonth.getFullYear() && month.getMonth() === thisMonth.getMonth();

  const who = [
    { id: null as string | null, label: 'Anyone' },
    ...people.map((p) => ({ id: p.id as string | null, label: p.id === me ? 'Me' : firstName(p.name) })).sort((a, b) => Number(b.id === me) - Number(a.id === me)),
  ];
  const canSave = draft.title.trim().length > 0;

  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      title={mode === 'add' ? 'Add a task' : draft.title}
      subtitle={mode === 'add' ? 'What needs doing, and who’s on it?' : 'Who’s on it, and by when?'}
      footer={
        <View style={styles.footer}>
          {onDelete ? <Button label="Delete" variant="danger" size="compact" style={styles.flex} onPress={onDelete} /> : null}
          <Button
            label={mode === 'add' ? 'Add task' : 'Save'}
            variant="dark"
            size="compact"
            style={styles.flex}
            disabled={!canSave}
            loading={busy}
            onPress={() => onSave({ ...draft, title: draft.title.trim() })}
          />
        </View>
      }
    >
      {mode === 'add' ? (
        <TextField
          label="Task"
          placeholder="Power bank, book the jeep…"
          value={draft.title}
          onChangeText={(title) => setDraft((d) => ({ ...d, title }))}
          maxLength={120}
          autoFocus
          returnKeyType="done"
        />
      ) : null}
      <View style={styles.block}>
        <V2Text variant="body14Bold" color="dark">
          Who’s doing it?
        </V2Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips} keyboardShouldPersistTaps="handled">
          {who.map((w) => (
            <Chip key={w.id ?? 'anyone'} label={w.label} fill="bg" role="checkbox" selected={draft.assigneeId === w.id} onPress={() => setDraft((d) => ({ ...d, assigneeId: w.id }))} />
          ))}
        </ScrollView>
      </View>
      <View style={styles.block}>
        <V2Text variant="body14Bold" color="dark">
          When?
        </V2Text>
        <View style={styles.wrap}>
          {dueChoices.map((c) => (
            <Chip
              key={c.value ?? 'none'}
              label={c.label}
              fill="bg"
              role="checkbox"
              selected={draft.dueOn === c.value && !calendar}
              onPress={() => {
                setCalendar(false);
                setDraft((d) => ({ ...d, dueOn: c.value }));
              }}
            />
          ))}
          <Chip
            label={custom ? shortDate(custom) : 'Pick a date'}
            fill="bg"
            role="checkbox"
            selected={calendar || Boolean(custom)}
            accessibilityLabel={custom ? `Due ${shortDate(custom)}, pick another date` : 'Pick a date'}
            onPress={() => {
              if (!calendar) setMonth(new Date(`${draft.dueOn ?? (startDate && startDate >= today ? startDate : today)}T12:00:00`));
              setCalendar(!calendar);
            }}
          />
        </View>
        {calendar ? (
          <View style={styles.calendar}>
            <View style={styles.monthRow}>
              <Pressable
                onPress={() => shiftMonth(-1)}
                disabled={atFirstMonth}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Previous month"
                style={({ pressed }) => [styles.arrow, (pressed || atFirstMonth) && styles.faint]}
              >
                <V2Text variant="body16Bold" color="dark">
                  ‹
                </V2Text>
              </Pressable>
              <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
                {`${MONTH_NAMES[month.getMonth()]} ${month.getFullYear()}`}
              </V2Text>
              <Pressable onPress={() => shiftMonth(1)} hitSlop={8} accessibilityRole="button" accessibilityLabel="Next month" style={({ pressed }) => [styles.arrow, pressed && styles.faint]}>
                <V2Text variant="body16Bold" color="dark">
                  ›
                </V2Text>
              </Pressable>
            </View>
            <MonthCalendar
              month={month}
              selected={draft.dueOn}
              isAvailable={(day) => day >= today}
              onSelect={(day) => {
                setDraft((d) => ({ ...d, dueOn: day }));
                setCalendar(false);
              }}
            />
          </View>
        ) : null}
        {draft.dueOn && draft.assigneeId === me ? (
          <V2Text variant="body12Medium" color="muted">
            {`We’ll remind you at ${P.reminderHour} AM on ${shortDate(draft.dueOn)}.`}
          </V2Text>
        ) : null}
        {onTestReminder ? <Chip label="Dev: test reminder in 5 seconds" fill="bg" onPress={onTestReminder} /> : null}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  footer: { flexDirection: 'row', gap: P.buttonGap },
  block: { gap: P.fieldGap },
  chips: { gap: P.kindsGap },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: P.kindsGap },
  calendar: { gap: P.formGap },
  monthRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  arrow: { width: v2Sizes.backButton, height: v2Sizes.backButton, borderRadius: v2Radii.round, alignItems: 'center', justifyContent: 'center', backgroundColor: v2Colors.bg },
  faint: { opacity: v2Opacity.pressed },
});
