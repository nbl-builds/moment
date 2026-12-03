import { getZonedParts, localDateTimeToIso, v2Booking, v2Colors, v2Opacity, v2Radii, v2Space } from '@moment/shared';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { BottomSheet, Button, V2Text } from '@/components/v2';
import type { ChainedVisit } from '../chain';
import { clock, clockShort, shortDay, visitLength } from '../format';
import { useVisitTimes } from '../queries';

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
 * Pick a time (1994:3812): free start times on the picked day, four a row,
 * under Morning, Afternoon and Evening (Pakistan time). Only free times are
 * listed, so Figma's dashed "taken" buttons don't appear.
 */
export function TimeSheet({ visible, serviceIds, date, minutes, staff, value, onSave, onClose }: TimeSheetProps) {
  const times = useVisitTimes(serviceIds, visible ? date : null);
  const [picked, setPicked] = useState<string | null>(null);
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setPicked(null);
  }

  const visits = times.data ?? [];
  const selected = picked ?? value;
  const visit = visits.find((v) => v.startsAt === selected) ?? null;
  const groups = PARTS.map((p) => ({
    ...p,
    visits: visits.filter((v) => {
      const h = getZonedParts(v.startsAt).hour;
      return h >= p.from && h < p.to;
    }),
  })).filter((g) => g.visits.length > 0);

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
      ) : groups.length === 0 ? (
        <V2Text variant="body14Medium" color="muted">
          No times left on this day. Pick another day.
        </V2Text>
      ) : (
        groups.map((g) => (
          <View key={g.key} style={styles.group}>
            <V2Text variant="body14Bold" color="muted" accessibilityRole="header">
              {g.label}
            </V2Text>
            {rows(g.visits).map((row, r) => (
              <View key={r} style={styles.row}>
                {row.map((v, i) => {
                  if (!v) return <View key={`gap-${i}`} style={styles.flex} />;
                  const on = v.startsAt === selected;
                  const { hour, minute } = getZonedParts(v.startsAt);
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

/** Fours, with the last row padded so buttons keep their width. */
function rows(visits: ChainedVisit[]): (ChainedVisit | null)[][] {
  const out: (ChainedVisit | null)[][] = [];
  for (let i = 0; i < visits.length; i += B.timesPerRow) {
    const row: (ChainedVisit | null)[] = visits.slice(i, i + B.timesPerRow);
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
  pressed: { opacity: v2Opacity.pressed },
});
