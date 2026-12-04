import {
  biggestDrift,
  SPECTRUM_KEYS,
  typeByCode,
  type AdventureType,
  type QuizAnswers,
  type QuizScores,
} from '@moment/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useSession } from '@/features/auth/use-session';
import { api } from '@/lib/api';

export const quizKeys = {
  all: ['quiz'] as const,
  history: (userId: string | undefined) => ['quiz', 'history', userId] as const,
  stats: (userId: string | undefined) => ['quiz', 'stats', userId] as const,
  group: (groupId: string) => ['quiz', 'group', groupId] as const,
};

type HistoryRow = Awaited<ReturnType<typeof api.quiz.history>>[number];

/** A v2 result with its type from the data file. */
export interface QuizResultV2 {
  id: string;
  scores: QuizScores;
  type: AdventureType;
  adjusted: boolean;
  takenAt: string;
}

export function toResult(row: HistoryRow | undefined | null): QuizResultV2 | null {
  if (!row || row.quiz_version !== 2 || row.pace == null || row.setting == null || row.company == null || row.style == null) return null;
  const type = typeByCode(row.type_code);
  if (!type) return null;
  return {
    id: row.id,
    scores: { pace: row.pace, setting: row.setting, company: row.company, style: row.style },
    type,
    adjusted: row.adjusted,
    takenAt: row.taken_at,
  };
}

/**
 * My quiz results. `latest` is the newest v2 result; `legacy` the v1 badge of
 * someone who has not taken v2 yet (still shown, with a nudge to retake).
 */
export function useQuizResults() {
  const userId = useSession()?.user.id;
  const query = useQuery({ queryKey: quizKeys.history(userId), queryFn: () => api.quiz.history(), enabled: Boolean(userId) });
  const rows = query.data ?? [];
  const v2 = rows.map(toResult).filter((r): r is QuizResultV2 => r !== null);
  const latest = v2[0] ?? null;
  const legacy = !latest ? (rows.find((r) => r.quiz_version === 1)?.badge ?? null) : null;
  return { ...query, latest, legacy, results: v2 };
}

const MONTH_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Drift note on Adventure stats: compared with the result from about a month
 * ago (else the one before). Null when there is nothing to compare.
 */
export function driftNote(results: QuizResultV2[]): string | null {
  const [now, ...older] = results;
  if (!now || older.length === 0) return null;
  const monthAgo = Date.parse(now.takenAt) - MONTH_MS;
  const base = older.find((r) => Date.parse(r.takenAt) <= monthAgo) ?? older[0]!;
  const drift = biggestDrift(now.scores, base.scores);
  const recent = Date.now() - Date.parse(base.takenAt) <= 2 * MONTH_MS;
  if (!drift) return recent ? 'Your type held steady this month' : 'Your type held steady since your last quiz';
  return `${recent ? 'This month' : 'Since your last quiz'} you moved ${drift.points}% towards ${drift.toward}`;
}

function useInvalidateQuiz() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      // Profile badge, Just for you, group badges and picks all follow the type.
      [quizKeys.all, ['me'], ['home'], ['see-all'], ['groups']].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    );
}

export function useSaveQuizResult() {
  const invalidate = useInvalidateQuiz();
  return useMutation({
    mutationFn: ({ scores, answers }: { scores: QuizScores; answers: QuizAnswers }) => api.quiz.save(scores, answers),
    onSuccess: () => invalidate(),
  });
}

export function useAdjustQuizResult() {
  const invalidate = useInvalidateQuiz();
  return useMutation({
    mutationFn: ({ resultId, scores }: { resultId: string; scores: QuizScores }) => api.quiz.adjust(resultId, scores),
    onSuccess: () => invalidate(),
  });
}

export function useAdventureStats() {
  const userId = useSession()?.user.id;
  return useQuery({ queryKey: quizKeys.stats(userId), queryFn: () => api.quiz.stats(), enabled: Boolean(userId) });
}

/** Members' latest scores for Group personality. */
export function useGroupQuizMembers(groupId: string | undefined) {
  return useQuery({
    queryKey: quizKeys.group(groupId ?? ''),
    queryFn: () => api.quiz.groupMembers(groupId as string),
    enabled: Boolean(groupId),
  });
}

export const sameScores = (a: QuizScores, b: QuizScores) => SPECTRUM_KEYS.every((k) => a[k] === b[k]);
