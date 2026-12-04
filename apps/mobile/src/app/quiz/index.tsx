import {
  adventureQuiz,
  leaning,
  minutesLeft,
  scoreAnswers,
  SPECTRUM_KEYS,
  spectrumOf,
  v2Colors,
  v2Quiz,
  v2Space,
  type QuizAnswers,
  type QuizScores,
  type SpectrumKey,
} from '@moment/shared';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ScreenStatusBar } from '@/lib/status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, BackHandler, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, ReduceMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '@/components/v2';
import { useLoginSheet } from '@/features/auth/login-sheet-provider';
import { useSession } from '@/features/auth/use-session';
import { PictureQuestion, QuizHeader, StatementQuestion } from '@/features/quiz/components/question-parts';
import { QuizIntro } from '@/features/quiz/components/quiz-intro';
import { QuizBuilding, QuizHalfway } from '@/features/quiz/components/quiz-moments';
import { clearQuizProgress, loadQuizProgress, saveQuizProgress } from '@/features/quiz/progress';
import { useSaveQuizResult } from '@/features/quiz/queries';

type Phase = 'loading' | 'intro' | 'question' | 'halfway' | 'building';

const QUESTIONS = adventureQuiz.questions;
const SECTIONS = adventureQuiz.spectrums.map((s) => s.label);
/** Halfway shows after the last Setting question (1982:3556). */
const HALFWAY_AFTER = QUESTIONS.map((q) => q.spectrum).lastIndexOf('setting');
/** Statements move on by themselves after this pause (Figma has no Next on them). */
const ADVANCE_MS = 280;
/** Building ticks one section at a time. */
const TICK_MS = 550;

const sectionIndex = (key: SpectrumKey) => SPECTRUM_KEYS.indexOf(key);
const firstUnanswered = (answers: QuizAnswers) => {
  const i = QUESTIONS.findIndex((q) => answers[q.id] === undefined);
  return i === -1 ? QUESTIONS.length - 1 : i;
};

/**
 * Adventure Quiz v2: Intro (1981:3552) -> 40 statement and picture questions
 * (1981:3613, 1981:3674) with Halfway (1982:3556) after Setting -> Building
 * your type (1982:3605) -> Result (/quiz/result). Answers are saved on the
 * device as you go, so "Finish later" and closing the app lose nothing.
 * Guests sign in at the end; they come back here (`?resume=1`) to save it.
 */
export default function QuizScreen() {
  const { resume } = useLocalSearchParams<{ resume?: string }>();
  const insets = useSafeAreaInsets();
  const session = useSession();
  const { openLoginSheet } = useLoginSheet();
  const save = useSaveQuizResult();

  const [phase, setPhase] = useState<Phase>('loading');
  const [answers, setAnswers] = useState<QuizAnswers>({});
  const [index, setIndex] = useState(0);
  const [ticks, setTicks] = useState(0);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const advanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const question = QUESTIONS[index];

  const leave = useCallback(() => {
    if (router.canGoBack()) router.back();
    else router.replace('/home');
  }, []);

  const submit = useCallback(
    (all: QuizAnswers) => {
      const scores = scoreAnswers(all) as QuizScores;
      setSaveError(null);
      setSaved(false);
      setTicks(0);
      setPhase('building');
      save.mutate(
        { scores, answers: all },
        {
          onSuccess: () => {
            setSaved(true);
            void clearQuizProgress();
          },
          onError: () => setSaveError('Check your connection and try again. Your answers are safe on this phone.'),
        },
      );
    },
    [save],
  );

  // Arrive: pick up saved answers. Back from signing in with a finished quiz: save it.
  useEffect(() => {
    if (session === undefined || phase !== 'loading') return;
    void loadQuizProgress().then((progress) => {
      const stored = progress?.answers ?? {};
      setAnswers(stored);
      setIndex(firstUnanswered(stored));
      if (progress?.finished && session && (resume === '1' || Object.keys(stored).length === QUESTIONS.length)) submit(stored);
      else setPhase('intro');
    });
  }, [session, phase, resume, submit]);

  // Building: tick the sections, then show the result once it is saved.
  useEffect(() => {
    if (phase !== 'building' || saveError) return;
    if (ticks < SECTIONS.length) {
      const t = setTimeout(() => setTicks((n) => n + 1), TICK_MS);
      return () => clearTimeout(t);
    }
    if (saved) router.replace('/quiz/result');
  }, [phase, ticks, saved, saveError]);

  useEffect(
    () => () => {
      if (advanceTimer.current) clearTimeout(advanceTimer.current);
    },
    [],
  );

  const finish = (all: QuizAnswers) => {
    if (session) {
      submit(all);
      return;
    }
    // Guests sign in first; the answers wait on the phone and this screen saves them after.
    void saveQuizProgress(all, true).then(() => openLoginSheet({ reason: 'quiz', returnTo: { pathname: '/quiz', params: { resume: '1' } } }));
  };

  const next = (all: QuizAnswers) => {
    if (index >= QUESTIONS.length - 1) {
      finish(all);
      return;
    }
    if (index === HALFWAY_AFTER) setPhase('halfway');
    setIndex(index + 1);
  };

  const answer = (value: number, autoAdvance: boolean) => {
    if (!question) return;
    const all = { ...answers, [question.id]: value };
    setAnswers(all);
    void saveQuizProgress(all);
    if (!autoAdvance) return;
    if (advanceTimer.current) clearTimeout(advanceTimer.current);
    advanceTimer.current = setTimeout(() => {
      advanceTimer.current = null;
      next(all);
    }, ADVANCE_MS);
  };

  const back = useCallback(() => {
    if (advanceTimer.current) {
      clearTimeout(advanceTimer.current);
      advanceTimer.current = null;
    }
    if (phase === 'halfway') {
      setIndex(HALFWAY_AFTER);
      setPhase('question');
    } else if (index > 0) setIndex(index - 1);
    else setPhase('intro');
  }, [phase, index]);

  // Android back: the previous question, like the back button.
  useEffect(() => {
    if (phase !== 'question' && phase !== 'halfway') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      back();
      return true;
    });
    return () => sub.remove();
  }, [phase, back]);

  if (phase === 'loading') {
    return (
      <View style={[styles.screen, styles.dark, styles.centre]}>
        <ActivityIndicator color={v2Colors.lime} />
      </View>
    );
  }

  if (phase === 'intro') {
    const answered = Object.keys(answers).length;
    return (
      <QuizIntro
        answered={answered}
        onLater={leave}
        onStart={() => {
          setIndex(firstUnanswered(answers));
          setPhase('question');
        }}
      />
    );
  }

  if (phase === 'halfway') {
    const partial = scoreAnswers(answers);
    const peek = (['pace', 'setting'] as const)
      .filter((k) => partial[k] !== undefined)
      .map((k) => {
        const lean = leaning(k, partial[k]!);
        return `${lean.label} ${lean.percent}%`;
      });
    return (
      <QuizHalfway
        doneLabels={SECTIONS.slice(0, 2)}
        minutesLeft={minutesLeft(QUESTIONS.length - index)}
        peek={peek}
        onKeepGoing={() => setPhase('question')}
        onFinishLater={leave}
      />
    );
  }

  if (phase === 'building') {
    return (
      <QuizBuilding
        sections={SECTIONS}
        done={Math.min(ticks, saved ? SECTIONS.length : SECTIONS.length - 1)}
        questionCount={QUESTIONS.length}
        error={saveError}
        onRetry={() => submit(answers)}
      />
    );
  }

  if (!question) return null;
  const section = sectionIndex(question.spectrum);
  const sectionQs = QUESTIONS.filter((q) => q.spectrum === question.spectrum);
  const inSection = sectionQs.indexOf(question);
  const label = spectrumOf(question.spectrum).label;
  const value = answers[question.id];
  const upNext = QUESTIONS[index + 1]?.text;

  return (
    <View style={styles.screen}>
      <ScreenStatusBar style="dark" />
      {/* No swipe-back mid-quiz: back steps through the questions instead. */}
      <Stack.Screen options={{ gestureEnabled: false }} />
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + v2Space.headerTop,
          paddingHorizontal: v2Space.screenX,
          // The picture question's Next bar sits below the scroll and keeps the bottom inset itself.
          paddingBottom: (question.kind === 'picture' ? 0 : insets.bottom) + v2Space.titleBottom,
        }}
        showsVerticalScrollIndicator={false}
      >
        <QuizHeader
          onBack={back}
          section={section}
          partial={inSection / sectionQs.length}
          caption={`${label} · ${index + 1} of ${QUESTIONS.length}`}
          timeLeft={`About ${minutesLeft(QUESTIONS.length - index)} min left`}
        />
        <Animated.View key={question.id} entering={FadeIn.duration(180).reduceMotion(ReduceMotion.System)} style={styles.body}>
          {question.kind === 'statement' ? (
            <StatementQuestion question={question} sectionLabel={label} value={value} onPick={(v) => answer(v, true)} upNext={upNext} />
          ) : (
            <PictureQuestion question={question} sectionLabel={label} value={value} onPick={(v) => answer(v, false)} />
          )}
        </Animated.View>
      </ScrollView>
      {question.kind === 'picture' ? (
        <View style={[styles.footer, { paddingBottom: insets.bottom + v2Space.titleBottom }]}>
          <Button label="Next" variant="dark" disabled={value === undefined} onPress={() => next(answers)} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  dark: { backgroundColor: v2Colors.dark },
  centre: { alignItems: 'center', justifyContent: 'center' },
  body: { marginTop: v2Quiz.headerToQuestion },
  footer: { paddingHorizontal: v2Space.screenX, paddingTop: v2Space.stack, backgroundColor: v2Colors.bg },
});
