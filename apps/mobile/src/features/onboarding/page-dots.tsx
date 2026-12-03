import { v2Colors, v2Onboarding } from '@moment/shared';
import { StyleSheet, View } from 'react-native';

/** v2 page dots (2005:3075): 8pt dots 6 apart; the active one is a 24pt dark pill. */
export function PageDots({ count, activeIndex }: { count: number; activeIndex: number }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`Page ${activeIndex + 1} of ${count}`}>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={[styles.dot, i === activeIndex && styles.active]} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'center', gap: v2Onboarding.dotGap },
  dot: { width: v2Onboarding.dot, height: v2Onboarding.dot, borderRadius: v2Onboarding.dot / 2, backgroundColor: v2Colors.mutedOnDark },
  active: { width: v2Onboarding.dotActive, backgroundColor: v2Colors.dark },
});
