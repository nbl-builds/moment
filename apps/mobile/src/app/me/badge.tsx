import { adventureLevel, SPECTRUM_KEYS, v2Colors, v2Quiz as q, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import { router } from 'expo-router';
import { ScreenStatusBar } from '@/lib/status-bar';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, Button, EmptyState, PageTitle, V2Text } from '@/components/v2';
import { SpectrumBar } from '@/features/quiz/components/spectrum-bar';
import { TypeBadge } from '@/features/quiz/components/type-badge';
import { driftNote, useAdventureStats, useQuizResults } from '@/features/quiz/queries';
import { shareType } from '@/features/quiz/share';

/**
 * Menu: Adventure stats (1983:3762): my type badge with its level, the four
 * spectrums, how they moved since last month, trips / bookings / reviews written, and
 * Retake quiz (any time; the old "after 3 bookings" rule is gone) and Share.
 * Older v1 badges stay readable and point to the new quiz.
 */
export default function AdventureStatsScreen() {
  const insets = useSafeAreaInsets();
  const quiz = useQuizResults();
  const stats = useAdventureStats();
  const { latest, legacy, results } = quiz;

  const counts = stats.data ?? { bookings: 0, trips: 0, reviews: 0, rating: null };
  const level = adventureLevel({ hasType: Boolean(latest), bookings: counts.bookings, trips: counts.trips, reviews: counts.reviews });
  const drift = driftNote(results) ?? 'Retake the quiz anytime to see how you change';

  let body;
  if (quiz.isPending) {
    body = <ActivityIndicator color={v2Colors.dark} style={styles.loading} />;
  } else if (quiz.isError || stats.isError) {
    body = (
      <EmptyState
        title="Couldn’t load your stats"
        body="Check your connection and try again."
        action={{ label: 'Try again', onPress: () => void Promise.all([quiz.refetch(), stats.refetch()]) }}
      />
    );
  } else if (!latest) {
    body = (
      <EmptyState
        title={legacy ? `You’re ${legacy.name}` : 'No type yet'}
        body={
          legacy
            ? 'That badge is from the old quiz. Take the new Adventure Quiz (about 6 minutes) to find your type out of 16.'
            : 'Answer 40 quick questions, about 6 minutes, and find your adventure type out of 16.'
        }
        action={{ label: 'Take the quiz', onPress: () => router.push('/quiz') }}
      />
    );
  } else {
    body = (
      <View style={styles.content}>
        <View style={styles.card}>
          <View style={styles.badgeRow}>
            <TypeBadge initials={latest.type.initials} size={q.badgeStats} />
            <View style={styles.flex}>
              <V2Text variant="h3" color="textOnDark" accessibilityRole="header">
                {latest.type.name}
              </V2Text>
              <View style={styles.levelRow}>
                <View style={styles.level}>
                  <V2Text variant="body12Bold" color="dark">
                    {`Level ${level.level}`}
                  </V2Text>
                </View>
                <V2Text variant="body12Medium" color="mutedOnDark">
                  {`${level.toNext} XP to level ${level.level + 1}`}
                </V2Text>
              </View>
            </View>
          </View>
          {SPECTRUM_KEYS.map((k) => (
            <SpectrumBar key={k} spectrum={k} score={latest.scores[k]} tone="dark" />
          ))}
          <View style={styles.drift}>
            <V2Text variant="body14SemiBold" color="lime">
              {drift}
            </V2Text>
          </View>
        </View>

        <View style={styles.row}>
          <Counter value={String(counts.trips)} label="Trips" />
          <Counter value={String(counts.bookings)} label="Bookings" />
          {/* Figma says "Rating"; for now it counts the reviews I wrote (guest rating by businesses is a later idea). */}
          <Counter value={String(counts.reviews)} label="Reviews written" />
        </View>

        <View style={styles.row}>
          <Button label="Retake quiz" variant="white" size="compact" onPress={() => router.push('/quiz')} style={styles.flex} />
          <Button label="Share badge" variant="lime" size="compact" onPress={() => shareType(latest)} style={styles.flex} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScreenStatusBar style="dark" />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: insets.bottom + v2Space.screenBottom }}
        showsVerticalScrollIndicator={false}
      >
        <BackButton />
        <PageTitle title="Adventure stats" />
        {body}
      </ScrollView>
    </View>
  );
}

function Counter({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.counter} accessible accessibilityLabel={`${label}: ${value}`}>
      <V2Text variant="h3" color="dark">
        {value}
      </V2Text>
      <V2Text variant="body12Medium" color="muted">
        {label}
      </V2Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  loading: { marginTop: v2Sizes.stickyBarSpace },
  content: { gap: v2Space.stack },
  card: { gap: q.statsGap, padding: q.statsPadding, borderRadius: q.statsRadius, backgroundColor: v2Colors.dark },
  badgeRow: { flexDirection: 'row', alignItems: 'center', gap: q.statsBadgeGap },
  flex: { flex: 1 },
  levelRow: { flexDirection: 'row', alignItems: 'center', gap: q.pillY, marginTop: q.statsLevelGap },
  level: { paddingHorizontal: q.pillX, paddingVertical: q.pillY, borderRadius: v2Radii.pill, backgroundColor: v2Colors.lime },
  drift: { paddingHorizontal: q.tipX, paddingVertical: q.tipY, borderRadius: q.tipRadius, backgroundColor: v2Colors.darkRaised },
  row: { flexDirection: 'row', gap: q.buttonsGap },
  counter: {
    flex: 1,
    gap: v2Space.lineGap,
    paddingHorizontal: q.counterX,
    paddingVertical: q.counterY,
    borderRadius: q.counterRadius,
    backgroundColor: v2Colors.card,
  },
});
