import { leaning, secondSide, SPECTRUM_KEYS, v2Colors, v2Opacity, v2Quiz, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import { router } from 'expo-router';
import { ScreenStatusBar } from '@/lib/status-bar';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, EmptyState, V2Text } from '@/components/v2';
import { SpectrumBar } from '@/features/quiz/components/spectrum-bar';
import { TypeBadge } from '@/features/quiz/components/type-badge';
import { useQuizResults } from '@/features/quiz/queries';
import { shareType } from '@/features/quiz/share';

/**
 * Quiz: Result (1982:3660): the type badge and name on a dark hero, its four
 * sides, the spectrum bars, "Best for you" with the second side, then "Does
 * this feel like you?" and Share.
 */
export default function QuizResultScreen() {
  const insets = useSafeAreaInsets();
  const { latest, isPending, isError, refetch } = useQuizResults();

  const done = () => {
    if (router.canGoBack()) router.back();
    else router.replace('/home');
  };

  if (!latest) {
    return (
      <View style={[styles.screen, styles.state, { paddingTop: insets.top }]}>
        <ScreenStatusBar style="dark" />
        {isPending ? (
          <ActivityIndicator color={v2Colors.dark} />
        ) : (
          <EmptyState
            title={isError ? 'Couldn’t load your type' : 'No type yet'}
            body={isError ? 'Check your connection and try again.' : 'Take the Adventure Quiz to find your type.'}
            action={isError ? { label: 'Try again', onPress: () => void refetch() } : { label: 'Take the quiz', onPress: () => router.replace('/quiz') }}
          />
        )}
      </View>
    );
  }

  const { type, scores } = latest;
  const second = secondSide(scores);

  return (
    <View style={styles.screen}>
      <ScreenStatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + v2Sizes.stickyBarSpace }} showsVerticalScrollIndicator={false}>
        <View style={[styles.hero, { paddingTop: insets.top + v2Quiz.heroTop }]}>
          <V2Text variant="body14Medium" color="mutedOnDark">
            Your adventure type
          </V2Text>
          <TypeBadge initials={type.initials} size={v2Quiz.badgeResult} />
          <V2Text variant="h1" color="textOnDark" align="center" accessibilityRole="header">
            {type.name}
          </V2Text>
          <View style={styles.sides}>
            {SPECTRUM_KEYS.map((k) => (
              <View key={k} style={styles.side}>
                <V2Text variant="body12Bold" color="lime">
                  {leaning(k, scores[k]).label}
                </V2Text>
              </View>
            ))}
          </View>
          <V2Text variant="body14Medium" color="mutedOnDark" align="center">
            {type.description}
          </V2Text>
        </View>

        <View style={styles.body}>
          <View style={styles.spectrums}>
            {SPECTRUM_KEYS.map((k) => (
              <SpectrumBar key={k} spectrum={k} score={scores[k]} />
            ))}
          </View>

          <View style={styles.best}>
            <V2Text variant="body16Bold" color="dark">
              Best for you
            </V2Text>
            <View style={styles.chips}>
              {type.bestFor.map((b) => (
                <View key={b} style={styles.chip}>
                  <V2Text variant="body12Bold" color="dark">
                    {b}
                  </V2Text>
                </View>
              ))}
            </View>
            <V2Text variant="body12Medium" color="muted">
              {`Second side: ${second.type.name} (${second.percent}%)`}
            </V2Text>
          </View>
        </View>
      </ScrollView>

      <Pressable
        onPress={done}
        accessibilityRole="button"
        accessibilityLabel="Done"
        hitSlop={8}
        style={({ pressed }) => [styles.done, { top: insets.top + v2Quiz.laterTop }, pressed && styles.pressed]}
      >
        <V2Text variant="body14Bold" color="textOnDark">
          Done
        </V2Text>
      </Pressable>

      <View style={[styles.footer, { paddingBottom: insets.bottom + v2Space.titleBottom }]}>
        <Button label="Does this feel like you?" variant="dark" onPress={() => router.push('/quiz/adjust')} style={styles.flex} />
        <Button label="Share" variant="lime" fullWidth={false} onPress={() => shareType(latest)} style={styles.share} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  state: { justifyContent: 'center', paddingHorizontal: v2Space.screenX },
  hero: {
    alignItems: 'center',
    gap: v2Quiz.heroGap,
    paddingHorizontal: v2Space.screenX,
    paddingBottom: v2Quiz.heroBottom,
    borderBottomLeftRadius: v2Quiz.heroRadius,
    borderBottomRightRadius: v2Quiz.heroRadius,
    backgroundColor: v2Colors.dark,
  },
  sides: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: v2Quiz.heroPillGap },
  side: { paddingHorizontal: v2Quiz.pillX, paddingVertical: v2Quiz.pillY, borderRadius: v2Radii.pill, backgroundColor: v2Colors.darkRaised },
  body: { paddingHorizontal: v2Space.screenX, marginTop: -v2Quiz.spectrumsOverlap, gap: v2Space.stack },
  spectrums: {
    gap: v2Quiz.spectrumsGap,
    padding: v2Quiz.spectrumsPadding,
    borderRadius: v2Quiz.spectrumsRadius,
    backgroundColor: v2Colors.card,
  },
  best: { gap: v2Quiz.bestGap, padding: v2Quiz.bestPadding, borderRadius: v2Quiz.bestRadius, backgroundColor: v2Colors.card },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: v2Quiz.bestChipGap },
  chip: {
    paddingHorizontal: v2Quiz.bestChipX,
    paddingVertical: v2Quiz.bestChipY,
    borderRadius: v2Quiz.bestChipRadius,
    backgroundColor: v2Colors.limeSoft,
  },
  done: {
    position: 'absolute',
    right: v2Space.screenX,
    paddingHorizontal: v2Quiz.laterX,
    paddingVertical: v2Quiz.laterY,
    borderRadius: v2Quiz.laterRadius,
    backgroundColor: v2Quiz.laterFill,
  },
  pressed: { opacity: v2Opacity.pressed },
  footer: {
    position: 'absolute',
    left: v2Space.screenX,
    right: v2Space.screenX,
    bottom: 0,
    flexDirection: 'row',
    gap: v2Quiz.buttonsGap,
  },
  flex: { flex: 1 },
  share: { paddingHorizontal: v2Quiz.shareX },
});
