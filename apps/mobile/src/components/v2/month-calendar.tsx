import { v2Colors, v2Opacity, v2Radii, v2Search, v2Space } from '@moment/shared';
import { useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { V2Text } from './text';

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;
const WEEKDAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] as const;
export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const;

/** "2026-01-24" for a local date. */
export const isoDay = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export interface MonthCalendarProps {
  /** Any day in the month to show. */
  month: Date;
  /** Selected day, "YYYY-MM-DD". */
  selected: string | null;
  /** Days that can be picked; others are drawn faint. */
  isAvailable: (day: string) => boolean;
  onSelect: (day: string) => void;
}

/**
 * v2 month grid (When sheet 2003:3587, Pick a day 1994:3437): weeks start on
 * Monday; 44pt day circles, 16 apart. Available days are grey with a bold
 * number, the selected day dark with a lime number, others faint. Narrow
 * phones shrink the circles to fit seven across.
 */
export function MonthCalendar({ month, selected, isAvailable, onSelect }: MonthCalendarProps) {
  const [width, setWidth] = useState(0);
  const cell = width > 0 ? Math.min(v2Search.day, Math.floor(width / 7)) : v2Search.day;

  const year = month.getFullYear();
  const m = month.getMonth();
  const lead = (new Date(year, m, 1).getDay() + 6) % 7; // Monday first
  const days = new Date(year, m + 1, 0).getDate();
  const slots: (number | null)[] = [...Array<null>(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (slots.length % 7) slots.push(null);
  const weeks = Array.from({ length: slots.length / 7 }, (_, w) => slots.slice(w * 7, w * 7 + 7));

  return (
    <View style={styles.grid} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      <View style={styles.week}>
        {WEEKDAYS.map((d, i) => (
          <View key={WEEKDAY_NAMES[i]} style={{ width: cell, alignItems: 'center' }} accessible={false}>
            <V2Text variant="body12Bold" color="muted">
              {d}
            </V2Text>
          </View>
        ))}
      </View>
      {weeks.map((week, w) => (
        <View key={w} style={styles.week}>
          {week.map((day, i) => {
            if (day === null) return <View key={`e${i}`} style={{ width: cell, height: cell }} />;
            const iso = isoDay(new Date(year, m, day));
            const on = iso === selected;
            const open = isAvailable(iso);
            return (
              <Pressable
                key={iso}
                disabled={!open}
                onPress={() => onSelect(iso)}
                accessibilityRole="button"
                accessibilityLabel={`${WEEKDAY_NAMES[i]} ${day} ${MONTH_NAMES[m]}`}
                accessibilityState={{ selected: on, disabled: !open }}
                style={({ pressed }) => [
                  styles.day,
                  { width: cell, height: cell },
                  open && styles.open,
                  on && styles.on,
                  pressed && styles.pressed,
                ]}
              >
                <V2Text variant={open ? 'body14Bold' : 'body14Medium'} color={on ? 'lime' : open ? 'dark' : 'mutedOnDark'}>
                  {day}
                </V2Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: v2Space.sheetGap },
  week: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { borderRadius: v2Radii.round, alignItems: 'center', justifyContent: 'center' },
  open: { backgroundColor: v2Colors.bg },
  on: { backgroundColor: v2Colors.dark },
  pressed: { opacity: v2Opacity.pressed },
});
