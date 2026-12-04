import { adventureQuiz, sidesOf, v2Colors, v2Opacity, v2Quiz, v2Sizes, v2Space, type Side, type SpectrumKey } from '@moment/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { ScreenStatusBar } from '@/lib/status-bar';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, Button, FilterChips, PageTitle, V2Text } from '@/components/v2';
import { TypeBadge } from '@/features/quiz/components/type-badge';

type Filter = 'all' | `${SpectrumKey}:${Side}`;

/** All, then each side: Thrill, Chill, Nature, City, Small circle, Big crowd, Planner, Spontaneous. */
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  ...adventureQuiz.spectrums.flatMap((s) => [
    { value: `${s.key}:left` as Filter, label: s.left },
    { value: `${s.key}:right` as Filter, label: s.right },
  ]),
];

/**
 * Quiz: All 16 types (1983:3637), opened from "Does this feel like you?".
 * Tap a type, then "Pick a different type" takes it back there to save.
 * Names are placeholders (not approved, plan section 8).
 */
export default function AllTypesScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { selected: initial } = useLocalSearchParams<{ selected?: string }>();
  const [selected, setSelected] = useState(initial ?? adventureQuiz.types[0]!.code);
  const [filter, setFilter] = useState<Filter>('all');

  const tileWidth = (width - v2Space.screenX * 2 - v2Quiz.gridGap * (v2Quiz.gridColumns - 1)) / v2Quiz.gridColumns;
  const types = adventureQuiz.types.filter((t) => {
    if (filter === 'all') return true;
    const [key, side] = filter.split(':') as [SpectrumKey, Side];
    return sidesOf(t.code)[key] === side;
  });

  return (
    <View style={styles.screen}>
      <ScreenStatusBar style="dark" />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: insets.bottom + v2Sizes.stickyBarSpace }}
        showsVerticalScrollIndicator={false}
      >
        <BackButton />
        <PageTitle title="16 adventure types" subtitle="Four spectrums, sixteen ways to explore." />
        <FilterChips chips={FILTERS} value={filter} onChange={setFilter} size="compact" accessibilityLabel="Filter types" />
        <View style={styles.grid} accessibilityRole="radiogroup">
          {types.map((t) => {
            const on = t.code === selected;
            return (
              <Pressable
                key={t.code}
                onPress={() => setSelected(t.code)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={`${t.name}. ${t.description}`}
                style={({ pressed }) => [styles.tile, { width: tileWidth }, on ? styles.tileOn : styles.tileOff, pressed && styles.pressed]}
              >
                <TypeBadge initials={t.initials} size={v2Quiz.badgeGrid} tone={on ? 'lime' : 'grey'} />
                <V2Text variant="body12Bold" color={on ? 'lime' : 'dark'} align="center">
                  {t.name}
                </V2Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + v2Space.titleBottom }]}>
        <Button
          label="Pick a different type"
          variant="dark"
          disabled={selected === initial}
          onPress={() => router.dismissTo({ pathname: '/quiz/adjust', params: { pick: selected } })}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: v2Quiz.gridGap, marginTop: v2Quiz.gridTop },
  tile: {
    height: v2Quiz.tileHeight,
    alignItems: 'center',
    gap: v2Quiz.tileGap,
    paddingHorizontal: v2Quiz.tileX,
    paddingVertical: v2Quiz.tileY,
    borderRadius: v2Quiz.tileRadius,
  },
  tileOn: { backgroundColor: v2Colors.dark },
  tileOff: { backgroundColor: v2Colors.card },
  pressed: { opacity: v2Opacity.pressed },
  footer: { position: 'absolute', left: v2Space.screenX, right: v2Space.screenX, bottom: 0 },
});
