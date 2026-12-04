import {
  leaning,
  scoresForType,
  SPECTRUM_KEYS,
  spectrumOf,
  typeForScores,
  v2Colors,
  v2Opacity,
  v2Quiz,
  v2Sizes,
  v2Space,
  type QuizScores,
} from '@moment/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { ScreenStatusBar } from '@/lib/status-bar';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { BackButton, Button, EmptyState, PageTitle, Radio, V2Text } from '@/components/v2';
import { SpectrumBar } from '@/features/quiz/components/spectrum-bar';
import { TypeBadge } from '@/features/quiz/components/type-badge';
import { sameScores, useAdjustQuizResult, useQuizResults } from '@/features/quiz/queries';

/**
 * Quiz: Does this feel like you? (1983:3559). "Yes, that's me" keeps the type;
 * dragging a bar (or picking from all 16 types, which comes back here with
 * `?pick=`) moves the scores, and the tip names the type that makes. Save
 * stores the new bars on the latest result and marks it adjusted.
 */
export default function AdjustTypeScreen() {
  const insets = useSafeAreaInsets();
  const { pick } = useLocalSearchParams<{ pick?: string }>();
  const { latest, isPending, isError, refetch } = useQuizResults();
  const adjust = useAdjustQuizResult();
  // My edits, tied to the type picked on All 16 types: picking one moves the bars onto it.
  const [edited, setEdited] = useState<{ pick?: string; scores: QuizScores } | null>(null);
  const base = latest ? (pick ? scoresForType(pick, latest.scores) : latest.scores) : null;
  const draft = edited && edited.pick === pick ? edited.scores : base;
  const setDraft = (update: (d: QuizScores) => QuizScores) => {
    if (draft) setEdited({ pick, scores: update(draft) });
  };

  if (!latest || !draft) {
    return (
      <View style={[styles.screen, styles.state, { paddingTop: insets.top }]}>
        {isPending ? (
          <ActivityIndicator color={v2Colors.dark} />
        ) : isError ? (
          <EmptyState title="Couldn’t load your type" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void refetch() }} />
        ) : (
          <EmptyState title="No type yet" body="Take the Adventure Quiz to find your type." action={{ label: 'Take the quiz', onPress: () => router.replace('/quiz') }} />
        )}
      </View>
    );
  }

  const original = latest.type;
  const kept = sameScores(draft, latest.scores);
  const current = typeForScores(draft);
  const flipped = SPECTRUM_KEYS.filter((k) => leaning(k, draft[k]).side !== leaning(k, latest.scores[k]).side);
  let tip: string | null = null;
  if (current.code !== original.code) {
    tip =
      flipped.length === 1
        ? `Moving ${spectrumOf(flipped[0]!).label} to ${leaning(flipped[0]!, draft[flipped[0]!]).label} makes you a ${current.name}`
        : `These changes make you a ${current.name}`;
  } else if (!kept) {
    tip = `You're still a ${current.name}`;
  }

  const save = () => {
    if (kept) {
      router.back();
      return;
    }
    adjust.mutate(
      { resultId: latest.id, scores: draft },
      {
        onSuccess: () => router.back(),
        onError: () => showToast('Couldn’t save your type. Check your connection and try again.'),
      },
    );
  };

  return (
    <View style={styles.screen}>
      <ScreenStatusBar style="dark" />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: insets.bottom + v2Sizes.stickyBarSpace }}
        showsVerticalScrollIndicator={false}
      >
        <BackButton />
        <PageTitle title="Does this feel like you?" subtitle="Your type is yours. Adjust it if something's off." />
        <View style={styles.content}>
          <Pressable
            onPress={() => setDraft(() => latest.scores)}
            accessibilityRole="radio"
            accessibilityState={{ selected: kept }}
            accessibilityLabel={`Yes, that's me. Keep ${original.name}`}
            style={({ pressed }) => [styles.option, kept ? styles.optionOn : styles.optionOff, pressed && styles.pressed]}
          >
            <TypeBadge initials={original.initials} size={v2Quiz.badgeOption} />
            <View style={styles.flex}>
              <V2Text variant="body16Bold" color={kept ? 'textOnDark' : 'dark'}>
                Yes, that’s me
              </V2Text>
              <V2Text variant="body12Medium" color={kept ? 'mutedOnDark' : 'muted'}>
                {`Keep ${original.name}`}
              </V2Text>
            </View>
            <Radio selected={kept} />
          </Pressable>

          <View style={styles.adjust}>
            <V2Text variant="body16Bold" color="dark">
              Not quite? Drag a bar
            </V2Text>
            {SPECTRUM_KEYS.map((k) => (
              <SpectrumBar key={k} spectrum={k} score={draft[k]} onChange={(score) => setDraft((d) => ({ ...d, [k]: score }))} />
            ))}
            {tip ? (
              <View style={styles.tip} accessibilityLiveRegion="polite">
                <V2Text variant="body14SemiBold" color="dark">
                  {tip}
                </V2Text>
              </View>
            ) : null}
          </View>

          <Pressable
            onPress={() => router.push({ pathname: '/quiz/types', params: { selected: current.code } })}
            accessibilityRole="button"
            style={({ pressed }) => [styles.seeAll, pressed && styles.pressed]}
          >
            <V2Text variant="body15Bold" color="dark">
              See all 16 types and pick one
            </V2Text>
            <V2Text variant="h3" color="dark">
              ›
            </V2Text>
          </Pressable>
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + v2Space.titleBottom }]}>
        <Button label="Save my type" variant="dark" loading={adjust.isPending} onPress={save} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  state: { justifyContent: 'center', paddingHorizontal: v2Space.screenX },
  content: { gap: v2Space.stack },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Quiz.optionGap,
    paddingHorizontal: v2Quiz.optionX,
    paddingVertical: v2Quiz.optionY,
    borderRadius: v2Quiz.optionRadius,
  },
  optionOn: { backgroundColor: v2Colors.dark },
  optionOff: { backgroundColor: v2Colors.card },
  flex: { flex: 1, gap: v2Space.lineGap },
  adjust: {
    gap: v2Quiz.cardGap,
    paddingHorizontal: v2Quiz.optionX,
    paddingVertical: v2Quiz.adjustY,
    borderRadius: v2Quiz.optionRadius,
    backgroundColor: v2Colors.card,
  },
  tip: { paddingHorizontal: v2Quiz.tipX, paddingVertical: v2Quiz.tipY, borderRadius: v2Quiz.tipRadius, backgroundColor: v2Colors.limeSoft },
  seeAll: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: v2Quiz.optionX,
    borderRadius: v2Quiz.optionRadius,
    backgroundColor: v2Colors.card,
  },
  pressed: { opacity: v2Opacity.pressed },
  footer: { position: 'absolute', left: v2Space.screenX, right: v2Space.screenX, bottom: 0 },
});
