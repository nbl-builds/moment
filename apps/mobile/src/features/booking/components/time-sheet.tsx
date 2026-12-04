import { getZonedParts, localDateTimeToIso, v2Booking, v2Colors, v2Opacity, v2Radii, v2Space } from '@moment/shared';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { BottomSheet, Button, V2Text } from '@/components/v2';
import type { ChainedVisit } from '../chain';
import { clock, clockShort, shortDay, visitLength } from '../format';
import { useTakenTimes, useVisitTimes } from '../queries';

const B = v2Booking;

export interface StaffInfo {
  name: string;
  avatarUrl: string | null;
}

interface TimeSheetProps {
  visible: boolean;
  serviceIds: string[];
  date: string | null;
  /** Length of the whole visit, for the subtitle ("Sat, 24 Jan · 1 hr 45 min"). */
  minutes: number;
  /** Staff by id, read out to screen readers ("3:00 PM with Ayesha"). */
  staff?: Map<string, StaffInfo>;
  value: string | null;
  onSave: (visit: ChainedVisit) => void;
  onClose: () => void;
}

const PARTS = [
  { key: 'morning', label: 'Morning', from: 0, to: 12 },
  { key: 'afternoon', label: 'Afternoon', from: 12, to: 17 },
  { key: 'evening', label: 'Evening', from: 17, to: 24 },
] as const;

/**
 * Pick a time (1994:3812): start times on the picked day, four a row, under
 * Morning, Afternoon and Evening (Pakistan time). Taken times (inside opening
 * hours, nobody free) are dashed and can't be picked; if they fail to load,
 * only free times show.
 */
export function TimeSheet({ visible, serviceIds, date, minutes, staff, value, onSave, onClose }: TimeSheetProps) {
  const times = useVisitTimes(serviceIds, visible ? date : null);
  const taken = useTakenTimes(serviceIds, visible ? date : null);
  const [picked, setPicked] = useState<string | null>(null);
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setPicked(null);
  }

  const visits = times.data ?? [];
  const selected = picked ?? value;
  const visit = visits.find((v) => v.startsAt === selected) ?? null;
  // Free visits plus taken starts (never one that is also free), in time order.
  const free = new Set(visits.map((v) => new Date(v.startsAt).getTime()));
  const slots: Slot[] = [
    ...visits.map((v) => ({ startsAt: v.startsAt, visit: v })),
    ...(taken.data ?? []).filter((t) => !free.has(new Date(t).getTime())).map((t) => ({ startsAt: t, visit: null })),
  ].sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime());
  const groups = PARTS.map((p) => ({
    ...p,
    slots: slots.filter((s) => {
      const h = getZonedParts(s.startsAt).hour;
      return h >= p.from && h < p.to;
    }),
  })).filter((g) => g.slots.length > 0);

  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      title="Pick a time"
      subtitle={date ? `${shortDay(localDateTimeToIso(date, '12:00'))} · ${visitLength(minutes)}` : undefined}
      footer={<Button label={visit ? `Choose ${clock(visit.startsAt)}` : 'Pick a time'} disabled={!visit} onPress={() => visit && onSave(visit)} />}
    >
      {times.isPending ? (
        <ActivityIndicator color={v2Colors.dark} style={styles.state} />
      ) : times.isError ? (
        <V2Text variant="body14Medium" color="orangeText">
          Couldn’t load times. Close and try again.
        </V2Text>
      ) : visits.length === 0 ? (
        <V2Text variant="body14Medium" color="muted">
          No times left on this day. Pick another day.
        </V2Text>
      ) : (
        groups.map((g) => (
          <View key={g.key} style={styles.group}>
            <V2Text variant="body14Bold" color="muted" accessibilityRole="header">
              {g.label}
            </V2Text>
            {rows(g.slots).map((row, r) => (
              <View key={r} style={styles.row}>
                {row.map((slot, i) => {
                  if (!slot) return <View key={`gap-${i}`} style={styles.flex} />;
                  const { hour, minute } = getZonedParts(slot.startsAt);
                  const v = slot.visit;
                  if (!v)
                    return (
                      <View key={slot.startsAt} style={[styles.time, styles.taken]} accessible accessibilityLabel={`${clock(slot.startsAt)}, taken`} accessibilityState={{ disabled: true }}>
                        <V2Text variant="body14Bold" color="subtle">
                          {clockShort(hour, minute)}
                        </V2Text>
                      </View>
                    );
                  const on = v.startsAt === selected;
                  const who = staff?.get(v.times[0]?.staff_id ?? '')?.name;
                  return (
                    <Pressable
                      key={v.startsAt}
                      onPress={() => setPicked(v.startsAt)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: on }}
                      accessibilityLabel={`${clock(v.startsAt)}${who ? ` with ${who}` : ''}`}
                      style={({ pressed }) => [styles.time, on && styles.on, pressed && styles.pressed]}
                    >
                      <V2Text variant="body14Bold" color={on ? 'lime' : 'dark'}>
                        {clockShort(hour, minute)}
                      </V2Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        ))
      )}
    </BottomSheet>
  );
}

/** A free visit, or a taken start time (`visit` null). */
interface Slot {
  startsAt: string;
  visit: ChainedVisit | null;
}

/** Fours, with the last row padded so buttons keep their width. */
function rows(slots: Slot[]): (Slot | null)[][] {
  const out: (Slot | null)[][] = [];
  for (let i = 0; i < slots.length; i += B.timesPerRow) {
    const row: (Slot | null)[] = slots.slice(i, i + B.timesPerRow);
    while (row.length < B.timesPerRow) row.push(null);
    out.push(row);
  }
  return out;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  state: { marginVertical: v2Space.emptyY },
  group: { gap: v2Space.sheetGap },
  row: { flexDirection: 'row', gap: B.timeGap },
  time: { flex: 1, height: B.time, borderRadius: v2Radii.tile, backgroundColor: v2Colors.bg, alignItems: 'center', justifyContent: 'center' },
  on: { backgroundColor: v2Colors.dark },
  taken: { backgroundColor: v2Colors.card, borderWidth: B.takenBorder, borderStyle: 'dashed', borderColor: v2Colors.takenBorder },
  pressed: { opacity: v2Opacity.pressed },
});
