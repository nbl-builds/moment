import { v2Colors, v2Groups, v2Opacity } from '@moment/shared';
import { Pressable, StyleSheet, View } from 'react-native';
import { V2Text } from '@/components/v2';
import { interestSections, type InterestTag } from '../labels';

/** One interest chip (Create group 2 1976:4321): white, or dark with a lime "✓ Name" when picked. */
export function InterestChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      style={({ pressed }) => [styles.chip, selected && styles.chipOn, pressed && styles.pressed]}
    >
      <V2Text variant="body14Bold" color={selected ? 'lime' : 'dark'}>
        {selected ? `✓ ${label}` : label}
      </V2Text>
    </Pressable>
  );
}

export interface InterestPickerProps {
  tags: InterestTag[];
  selected: string[];
  onToggle: (id: string) => void;
  /** Section labels ("Outdoors"); Join from invite shows the chips without them. */
  showSections?: boolean;
}

/** Interest chips by section: Outdoors, Food and fun, Culture. */
export function InterestPicker({ tags, selected, onToggle, showSections = true }: InterestPickerProps) {
  const sections = interestSections(tags);
  if (!showSections) {
    return (
      <View style={styles.chips}>
        {sections.flatMap((s) => s.tags).map((t) => (
          <InterestChip key={t.id} label={t.name} selected={selected.includes(t.id)} onPress={() => onToggle(t.id)} />
        ))}
      </View>
    );
  }
  return (
    <View style={styles.sections}>
      {sections.map((s) => (
        <View key={s.key} style={styles.section}>
          <V2Text variant="body14Bold" color="muted" accessibilityRole="header">
            {s.label}
          </V2Text>
          <View style={styles.chips}>
            {s.tags.map((t) => (
              <InterestChip key={t.id} label={t.name} selected={selected.includes(t.id)} onPress={() => onToggle(t.id)} />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  sections: { gap: v2Groups.interestSectionGap },
  section: { gap: v2Groups.interestLabelGap },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: v2Groups.interestGap },
  chip: {
    paddingHorizontal: v2Groups.interestX,
    paddingVertical: v2Groups.interestY,
    borderRadius: v2Groups.interestRadius,
    backgroundColor: v2Colors.card,
  },
  chipOn: { backgroundColor: v2Colors.dark },
  pressed: { opacity: v2Opacity.pressed },
});
