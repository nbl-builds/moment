import { v2Colors, v2Space, v2Trips } from '@moment/shared';
import { StyleSheet, View } from 'react-native';
import { V2Text } from '@/components/v2';
import { dayLabel } from '../labels';

const T = v2Trips;

export interface ItineraryStep {
  position: number;
  day_from: number | null;
  day_to: number | null;
  title: string;
  description: string | null;
}

/**
 * Itinerary days (Tour detail 2011:2662): a 14pt dot per stop (the first lime,
 * the rest dark) with a grey line down to the next, then "Day 1" on a day's
 * first stop, the title and a short line.
 */
export function Itinerary({ steps }: { steps: ItineraryStep[] }) {
  const sorted = [...steps].sort((a, b) => a.position - b.position);
  return (
    <View style={styles.list}>
      {sorted.map((step, i) => {
        const last = i === sorted.length - 1;
        // A day's label shows once, on its first stop ("Day 1", then the day's other stops).
        const prev = sorted[i - 1];
        const sameDay = prev && step.day_from !== null && prev.day_from === step.day_from && prev.day_to === step.day_to;
        const day = sameDay ? null : dayLabel(step, i);
        return (
          <View key={step.position} style={styles.row} accessible accessibilityLabel={[day, step.title, step.description].filter(Boolean).join(', ')}>
            <View style={styles.rail}>
              <View style={[styles.dot, { backgroundColor: v2Colors[i === 0 ? 'lime' : 'dark'] }]} />
              {last ? null : <View style={styles.line} />}
            </View>
            <View style={styles.text}>
              {day ? (
                <V2Text variant="body12Bold" color="muted">
                  {day}
                </V2Text>
              ) : null}
              <V2Text variant="body15Bold" color="dark">
                {step.title}
              </V2Text>
              {step.description ? (
                <V2Text variant="body12Medium" color="muted">
                  {step.description}
                </V2Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: T.sectionGap },
  row: { flexDirection: 'row', gap: T.dayGap },
  // The line runs down beside the text and stops short of the next day's dot, as in Figma.
  rail: { width: T.dayDot, alignItems: 'center' },
  dot: { width: T.dayDot, height: T.dayDot, borderRadius: T.dayDot / 2 },
  line: { flex: 1, width: T.dayLine, backgroundColor: v2Colors.mutedOnDark },
  text: { flex: 1, gap: v2Space.lineGap },
});
