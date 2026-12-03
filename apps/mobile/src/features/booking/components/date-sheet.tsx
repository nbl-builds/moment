import { localDateTimeToIso, toLocalDate, v2Booking, v2Colors, v2Opacity, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { BottomSheet, Button, MONTH_NAMES, MonthCalendar, V2Text } from '@/components/v2';
import { shortDay } from '../format';
import { BOOKING_WINDOW_DAYS, nextMonth, prevMonth, useAvailableDates } from '../queries';

const B = v2Booking;

interface DateSheetProps {
  visible: boolean;
  serviceIds: string[];
  /** Selected local date (YYYY-MM-DD). */
  value: string | null;
  onSelect: (date: string) => void;
  onClose: () => void;
}

/**
 * Pick a day (1994:3574): a month grid where days with a free time for the
 * whole cart are grey and bold; the picked day is dark. "Choose Sat, 24 Jan"
 * goes on to Pick a time. Arrows beside the month (not in Figma) move through
 * the 60-day booking window.
 */
export function DateSheet({ visible, serviceIds, value, onSelect, onClose }: DateSheetProps) {
  const [now] = useState(() => Date.now());
  const today = toLocalDate(now);
  const firstMonth = `${today.slice(0, 7)}-01`;
  const lastDay = toLocalDate(now + BOOKING_WINDOW_DAYS * 86_400_000);
  const [month, setMonth] = useState(() => `${(value ?? today).slice(0, 7)}-01`);
  const [picked, setPicked] = useState<string | null>(null);
  const [wasVisible, setWasVisible] = useState(visible);
  const dates = useAvailableDates(serviceIds, month, visible);

  // Reopening starts from the booked day (reset during render, not in an effect).
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setPicked(null);
      setMonth(`${(value ?? today).slice(0, 7)}-01`);
    }
  }

  const selected = picked ?? value;
  const [y, m] = month.split('-').map(Number) as [number, number];
  const canPrev = month > firstMonth;
  const canNext = nextMonth(month) <= lastDay;

  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      title="Pick a day"
      footer={
        <Button
          label={selected ? `Choose ${shortDay(localDateTimeToIso(selected, '12:00'))}` : 'Pick a day'}
          disabled={!selected}
          onPress={() => selected && onSelect(selected)}
        />
      }
    >
      <View style={styles.monthRow}>
        <V2Text variant="body14Medium" color="muted" style={styles.flex} accessibilityRole="header">
          {MONTH_NAMES[m - 1]} {y}
        </V2Text>
        {dates.isFetching ? <ActivityIndicator size="small" color={v2Colors.muted} /> : null}
        <Arrow direction="prev" disabled={!canPrev} onPress={() => setMonth(prevMonth(month))} />
        <Arrow direction="next" disabled={!canNext} onPress={() => setMonth(nextMonth(month))} />
      </View>
      <MonthCalendar
        month={new Date(y, m - 1, 1)}
        selected={selected}
        isAvailable={(d) => d >= today && d <= lastDay && Boolean(dates.data?.has(d))}
        onSelect={setPicked}
      />
      {dates.isError ? (
        <V2Text variant="body12Medium" color="orangeText">
          Couldn’t load free days. Close and try again.
        </V2Text>
      ) : dates.data && dates.data.size === 0 && !dates.isFetching ? (
        <V2Text variant="body12Medium" color="muted">
          {canNext ? 'No free days this month. Try the next one.' : 'No free days left this month.'}
        </V2Text>
      ) : null}
      <View style={styles.legend}>
        <Legend label="Available" fill={v2Colors.bg} />
        <Legend label="Selected" fill={v2Colors.dark} />
      </View>
    </BottomSheet>
  );
}

function Legend({ label, fill }: { label: string; fill: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.dot, { backgroundColor: fill }]} />
      <V2Text variant="body12Medium" color="muted">
        {label}
      </V2Text>
    </View>
  );
}

function Arrow({ direction, disabled, onPress }: { direction: 'prev' | 'next'; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={direction === 'prev' ? 'Previous month' : 'Next month'}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [styles.arrow, disabled && styles.off, pressed && styles.pressed]}
    >
      <Icon name="chevron-left" size={v2Sizes.fieldIcon} v2Color="dark" style={direction === 'next' && styles.flip} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  monthRow: { flexDirection: 'row', alignItems: 'center', gap: v2Space.cardGap, marginTop: -v2Space.sheetGap + v2Space.titleSubtitle },
  arrow: {
    width: v2Sizes.rowTileHeight,
    height: v2Sizes.rowTileHeight,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  off: { opacity: v2Opacity.disabled },
  pressed: { opacity: v2Opacity.pressed },
  flip: { transform: [{ rotate: '180deg' }] },
  legend: { flexDirection: 'row', gap: B.legendGap },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: B.legendDotGap },
  dot: { width: B.legendDot, height: B.legendDot, borderRadius: B.legendDot / 2 },
});
