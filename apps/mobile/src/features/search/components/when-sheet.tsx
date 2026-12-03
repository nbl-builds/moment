import { v2Colors, v2Opacity, v2Radii, v2Search, v2Sizes, v2Space } from '@moment/shared';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { BottomSheet, Button, isoDay, MONTH_NAMES, MonthCalendar, V2Text } from '@/components/v2';
import { dayLabel, WHEN_DAYS_AHEAD } from '../filters';

export interface WhenSheetProps {
  visible: boolean;
  value: string | null;
  onDone: (day: string | null) => void;
  onClose: () => void;
}

const startOfMonth = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);

/**
 * When, "Pick a day" (2003:3587): one day from today up to 90 days ahead.
 * Tap the chosen day again to search any day. Month arrows are not in Figma
 * (it shows one month); they appear only when the window runs into it.
 */
export function WhenSheet({ visible, value, onDone, onClose }: WhenSheetProps) {
  const today = new Date();
  const first = isoDay(today);
  const last = isoDay(new Date(today.getFullYear(), today.getMonth(), today.getDate() + WHEN_DAYS_AHEAD));
  const [draft, setDraft] = useState<string | null>(value);
  const [month, setMonth] = useState(() => startOfMonth(today));

  // Start from the applied day (and its month) each time the sheet opens.
  const [open, setOpen] = useState(visible);
  if (visible !== open) {
    setOpen(visible);
    if (visible) {
      setDraft(value);
      const [y, m] = (value ?? first).split('-').map(Number) as [number, number];
      setMonth(new Date(y, m - 1, 1));
    }
  }

  const prevOk = month > startOfMonth(today);
  const nextOk = isoDay(new Date(month.getFullYear(), month.getMonth() + 1, 1)) <= last;
  const shift = (by: number) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + by, 1));

  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      accessibilityLabel="Pick a day"
      footer={<Button label={draft ? `Choose ${dayLabel(draft)}` : 'Choose any day'} onPress={() => onDone(draft)} />}
    >
      {/* Title and month as the sheet's title block (title, then the month 4 below). */}
      <View style={styles.titleBlock}>
        <V2Text variant="h3" color="dark">
          Pick a day
        </V2Text>
        <View style={styles.monthRow}>
          <V2Text variant="body14Medium" color="muted" style={styles.flex}>
            {MONTH_NAMES[month.getMonth()]} {month.getFullYear()}
          </V2Text>
          <MonthArrow direction="left" enabled={prevOk} onPress={() => shift(-1)} />
          <MonthArrow direction="right" enabled={nextOk} onPress={() => shift(1)} />
        </View>
      </View>
      <MonthCalendar
        month={month}
        selected={draft}
        isAvailable={(d) => d >= first && d <= last}
        onSelect={(d) => setDraft((cur) => (cur === d ? null : d))}
      />
      <View style={styles.legend}>
        <Legend color="bg" label="Available" />
        <Legend color="dark" label="Selected" />
      </View>
    </BottomSheet>
  );
}

function MonthArrow({ direction, enabled, onPress }: { direction: 'left' | 'right'; enabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!enabled}
      hitSlop={10}
      accessibilityRole="button"
      accessibilityLabel={direction === 'left' ? 'Previous month' : 'Next month'}
      accessibilityState={{ disabled: !enabled }}
      style={({ pressed }) => [!enabled && styles.disabled, pressed && styles.pressed]}
    >
      <Icon name={direction === 'left' ? 'chevron-left' : 'chevron-right'} size={v2Sizes.fieldIcon} v2Color="dark" />
    </Pressable>
  );
}

function Legend({ color, label }: { color: 'bg' | 'dark'; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: v2Colors[color] }]} />
      <V2Text variant="body12Medium" color="muted">
        {label}
      </V2Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  titleBlock: { gap: v2Space.titleSubtitle },
  monthRow: { flexDirection: 'row', alignItems: 'center', gap: v2Search.legendItemGap },
  legend: { flexDirection: 'row', gap: v2Search.legendItemGap },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: v2Search.legendGap },
  legendDot: { width: v2Search.legendDot, height: v2Search.legendDot, borderRadius: v2Radii.round },
  disabled: { opacity: v2Opacity.disabled },
  pressed: { opacity: v2Opacity.pressed },
});
