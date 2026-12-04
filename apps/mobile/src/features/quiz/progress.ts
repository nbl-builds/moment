import AsyncStorage from '@react-native-async-storage/async-storage';
import type { QuizAnswers } from '@moment/shared';

/**
 * Answers in progress, saved on the device after every answer ("Pause anytime.
 * We save your answers.", Intro 1981:3607). "Finish later" and closing the app
 * keep them; the next Start picks up at the first unanswered question. A guest
 * who finishes signs in first: `finished` tells Home to bring them back here.
 */
export interface QuizProgress {
  answers: QuizAnswers;
  finished: boolean;
  savedAt: number;
}

const KEY = 'moment.adventureQuiz.v2';
/** Answers older than this are dropped. */
const TTL_MS = 30 * 24 * 60 * 60 * 1000;

export async function loadQuizProgress(): Promise<QuizProgress | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<QuizProgress>;
    if (typeof parsed.savedAt !== 'number' || Date.now() - parsed.savedAt > TTL_MS) {
      await AsyncStorage.removeItem(KEY);
      return null;
    }
    const answers: QuizAnswers = {};
    for (const [id, value] of Object.entries(parsed.answers ?? {})) if (typeof value === 'number') answers[id] = value;
    return { answers, finished: parsed.finished === true, savedAt: parsed.savedAt };
  } catch {
    return null;
  }
}

export async function saveQuizProgress(answers: QuizAnswers, finished = false): Promise<void> {
  try {
    await AsyncStorage.setItem(KEY, JSON.stringify({ answers, finished, savedAt: Date.now() }));
  } catch {
    // Without storage the quiz still works; it just can't resume.
  }
}

export async function clearQuizProgress(): Promise<void> {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}

/** A guest finished the quiz and is signing in: Home sends them back to save it. */
export async function hasFinishedQuizWaiting(): Promise<boolean> {
  return (await loadQuizProgress())?.finished === true;
}
