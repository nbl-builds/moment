/**
 * Adventure Quiz v2 (Figma App Design 2, 1981:3551): about 40 questions over
 * four spectrums, giving 16 types. The content lives in `adventure-quiz.json`
 * (editable without code changes); this module checks it and does the maths.
 *
 * A spectrum score is 0 to 100: the share towards its LEFT side (Thrill,
 * Nature, Small circle, Planner). 50 or more counts as the left side.
 */
import { z } from 'zod';
import raw from './adventure-quiz.json';

export const SPECTRUM_KEYS = ['pace', 'setting', 'company', 'style'] as const;
export type SpectrumKey = (typeof SPECTRUM_KEYS)[number];
export type Side = 'left' | 'right';
export type QuizScores = Record<SpectrumKey, number>;
/** Answer per question id: statement 1 (strongly agree) to 7 (strongly disagree); picture: the choice index. */
export type QuizAnswers = Record<string, number>;

/** Statement scale: 7 points, Agree on the left (1981:3656). */
export const STATEMENT_POINTS = 7;
const STATEMENT_MID = (STATEMENT_POINTS + 1) / 2;
/** The most one question can move a spectrum (statement ends and picture weights). */
const MAX_PULL = STATEMENT_MID - 1;

const sideSchema = z.enum(['left', 'right']);
const spectrumKeySchema = z.enum(SPECTRUM_KEYS);

const questionSchema = z.discriminatedUnion('kind', [
  z.object({
    id: z.string().min(1),
    spectrum: spectrumKeySchema,
    kind: z.literal('statement'),
    text: z.string().min(1),
    toward: sideSchema,
  }),
  z.object({
    id: z.string().min(1),
    spectrum: spectrumKeySchema,
    kind: z.literal('picture'),
    text: z.string().min(1),
    choices: z
      .array(
        z.object({
          label: z.string().min(1),
          image: z.string().regex(/^(asset:|https:\/\/|storage:\/\/)/, 'image must be asset:, https:// or storage://'),
          weight: z.number().int().min(-MAX_PULL).max(MAX_PULL),
        }),
      )
      .length(4),
  }),
]);

const quizSchema = z
  .object({
    version: z.literal(2),
    namesApproved: z.boolean(),
    minutes: z.number().positive(),
    spectrums: z
      .array(
        z.object({
          key: spectrumKeySchema,
          label: z.string(),
          left: z.string(),
          right: z.string(),
          letters: z.tuple([z.string().length(1), z.string().length(1)]),
        }),
      )
      .length(4),
    questions: z.array(questionSchema).min(SPECTRUM_KEYS.length),
    types: z
      .array(
        z.object({
          code: z.string().length(4),
          name: z.string().min(1),
          initials: z.string().min(1).max(3),
          description: z.string().min(1),
          bestFor: z.array(z.string().min(1)).min(1),
        }),
      )
      .length(16),
    groupTypes: z
      .array(z.object({ pace: sideSchema, setting: sideSchema, company: sideSchema, name: z.string(), tagline: z.string() }))
      .length(8),
    groupMix: z.object({ leftleft: z.string(), leftright: z.string(), rightleft: z.string(), rightright: z.string() }),
    levels: z.object({
      xpPerLevel: z.number().int().positive(),
      xp: z.object({ quiz: z.number().int(), booking: z.number().int(), trip: z.number().int(), review: z.number().int() }),
    }),
  })
  .superRefine((q, ctx) => {
    if (q.spectrums.map((s) => s.key).join() !== SPECTRUM_KEYS.join()) {
      ctx.addIssue({ code: 'custom', message: `spectrums must be in the order ${SPECTRUM_KEYS.join(', ')}` });
    }
    const ids = new Set<string>();
    let section = 0;
    for (const question of q.questions) {
      if (ids.has(question.id)) ctx.addIssue({ code: 'custom', message: `duplicate question id ${question.id}` });
      ids.add(question.id);
      const at = SPECTRUM_KEYS.indexOf(question.spectrum);
      if (at < section) ctx.addIssue({ code: 'custom', message: `question ${question.id} is outside its section` });
      section = at;
    }
    for (const key of SPECTRUM_KEYS) {
      if (!q.questions.some((x) => x.spectrum === key)) ctx.addIssue({ code: 'custom', message: `no questions for ${key}` });
    }
    const codes = new Set(q.types.map((t) => t.code));
    for (const code of allTypeCodes(q.spectrums.map((s) => s.letters))) {
      if (!codes.has(code)) ctx.addIssue({ code: 'custom', message: `missing type ${code}` });
    }
  });

function allTypeCodes(letters: [string, string][]): string[] {
  return letters.reduce<string[]>((codes, [l, r]) => codes.flatMap((c) => [c + l, c + r]), ['']);
}

export type AdventureQuiz = z.infer<typeof quizSchema>;
export type QuizQuestionV2 = AdventureQuiz['questions'][number];
export type AdventureType = AdventureQuiz['types'][number];
export type Spectrum = AdventureQuiz['spectrums'][number];

/** The checked quiz content. Throws at load if the data file is broken (the tests catch it first). */
export const adventureQuiz: AdventureQuiz = quizSchema.parse(raw);

export const spectrumOf = (key: SpectrumKey): Spectrum => adventureQuiz.spectrums.find((s) => s.key === key)!;

/** Questions of one section, in order. */
export const sectionQuestions = (key: SpectrumKey) => adventureQuiz.questions.filter((q) => q.spectrum === key);

/** How far one answer moves its spectrum: -3 (all right) to 3 (all left). */
export function answerPull(question: QuizQuestionV2, answer: number): number {
  if (question.kind === 'statement') {
    const agree = STATEMENT_MID - Math.min(STATEMENT_POINTS, Math.max(1, Math.round(answer)));
    return question.toward === 'left' ? agree : -agree;
  }
  return question.choices[answer]?.weight ?? 0;
}

/** Scores for the spectrums with at least one answer (others are left out). */
export function scoreAnswers(answers: QuizAnswers, questions: readonly QuizQuestionV2[] = adventureQuiz.questions): Partial<QuizScores> {
  const scores: Partial<QuizScores> = {};
  for (const key of SPECTRUM_KEYS) {
    let pull = 0;
    let count = 0;
    for (const q of questions) {
      if (q.spectrum !== key || answers[q.id] === undefined) continue;
      pull += answerPull(q, answers[q.id]!);
      count += 1;
    }
    if (count > 0) scores[key] = clampScore(50 + (50 * pull) / (MAX_PULL * count));
  }
  return scores;
}

export const clampScore = (n: number) => Math.min(100, Math.max(0, Math.round(n)));

export const sideFor = (score: number): Side => (score >= 50 ? 'left' : 'right');

/** "78% Thrill" parts: the side a score leans to and how strongly. */
export function leaning(key: SpectrumKey, score: number): { side: Side; label: string; percent: number } {
  const s = spectrumOf(key);
  const side = sideFor(score);
  return side === 'left' ? { side, label: s.left, percent: clampScore(score) } : { side, label: s.right, percent: clampScore(100 - score) };
}

export function typeCode(scores: QuizScores): string {
  return adventureQuiz.spectrums.map((s) => s.letters[sideFor(scores[s.key]) === 'left' ? 0 : 1]).join('');
}

export const typeByCode = (code: string | null | undefined): AdventureType | undefined =>
  code ? adventureQuiz.types.find((t) => t.code === code.toUpperCase()) : undefined;

export const typeForScores = (scores: QuizScores): AdventureType => typeByCode(typeCode(scores))!;

/** Sides of a type code, per spectrum. */
export function sidesOf(code: string): Record<SpectrumKey, Side> {
  const sides = {} as Record<SpectrumKey, Side>;
  adventureQuiz.spectrums.forEach((s, i) => {
    sides[s.key] = code[i] === s.letters[0] ? 'left' : 'right';
  });
  return sides;
}

/**
 * "Second side": the type you would be if your weakest spectrum flipped, with
 * how much of you points that way (Result 1982:3736).
 */
export function secondSide(scores: QuizScores): { type: AdventureType; percent: number } {
  const weakest = [...SPECTRUM_KEYS].sort((a, b) => Math.abs(scores[a] - 50) - Math.abs(scores[b] - 50))[0]!;
  const flipped = { ...scores, [weakest]: flipScore(scores[weakest]) };
  return { type: typeForScores(flipped), percent: 100 - leaning(weakest, scores[weakest]).percent };
}

/** The same strength on the other side (50 moves to 49 so it really flips). */
const flipScore = (score: number) => {
  const mirrored = 100 - score;
  return sideFor(mirrored) === sideFor(score) ? 49 : mirrored;
};

/** Scores moved onto a type's sides, keeping each spectrum's strength ("Pick a different type"). */
export function scoresForType(code: string, from: QuizScores): QuizScores {
  const sides = sidesOf(code);
  const next = { ...from };
  for (const key of SPECTRUM_KEYS) {
    if (sideFor(from[key]) !== sides[key]) next[key] = flipScore(from[key]);
  }
  return next;
}

/** Biggest move between two results ("This month you moved 3% towards Planner"). */
export function biggestDrift(now: QuizScores, before: QuizScores): { key: SpectrumKey; toward: string; points: number } | null {
  let best: { key: SpectrumKey; toward: string; points: number } | null = null;
  for (const key of SPECTRUM_KEYS) {
    const delta = now[key] - before[key];
    const points = Math.abs(delta);
    if (points >= 1 && (!best || points > best.points)) {
      const s = spectrumOf(key);
      best = { key, toward: delta > 0 ? s.left : s.right, points };
    }
  }
  return best;
}

export interface AdventureActivity {
  hasType: boolean;
  bookings: number;
  trips: number;
  reviews: number;
}

/** Level and XP (Adventure stats 1983:3800). The XP rules are in the data file. */
export function adventureLevel(activity: AdventureActivity): { level: number; xp: number; toNext: number } {
  const { xp: rules, xpPerLevel } = adventureQuiz.levels;
  const xp =
    (activity.hasType ? rules.quiz : 0) + activity.bookings * rules.booking + activity.trips * rules.trip + activity.reviews * rules.review;
  const level = Math.floor(xp / xpPerLevel) + 1;
  return { level, xp, toNext: level * xpPerLevel - xp };
}

/** Questions left to minutes ("About 6 min left"). */
export function minutesLeft(remaining: number): number {
  const perQuestion = adventureQuiz.minutes / adventureQuiz.questions.length;
  return Math.max(1, Math.round(remaining * perQuestion));
}

export interface GroupPersonality {
  name: string;
  tagline: string;
  /** Average scores of the members with a type. */
  scores: QuizScores;
  /** Pace and Setting mix, biggest first; shares add up to 100. */
  mix: { label: string; percent: number }[];
}

/** Group type from members' scores (Group personality 1983:3881). Null without anyone's scores. */
export function groupPersonality(members: readonly QuizScores[]): GroupPersonality | null {
  if (members.length === 0) return null;
  const avg = {} as QuizScores;
  for (const key of SPECTRUM_KEYS) avg[key] = clampScore(members.reduce((n, m) => n + m[key], 0) / members.length);
  const group =
    adventureQuiz.groupTypes.find(
      (g) => g.pace === sideFor(avg.pace) && g.setting === sideFor(avg.setting) && g.company === sideFor(avg.company),
    ) ?? adventureQuiz.groupTypes[0]!;

  // Each member splits over the four Pace x Setting corners by how far they lean.
  const corners = { leftleft: 0, leftright: 0, rightleft: 0, rightright: 0 };
  for (const m of members) {
    const p = m.pace / 100;
    const s = m.setting / 100;
    corners.leftleft += p * s;
    corners.leftright += p * (1 - s);
    corners.rightleft += (1 - p) * s;
    corners.rightright += (1 - p) * (1 - s);
  }
  const mix = toPercents(Object.entries(corners).map(([k, v]) => ({ label: adventureQuiz.groupMix[k as keyof typeof corners], value: v })))
    .filter((m) => m.percent > 0)
    .sort((a, b) => b.percent - a.percent);
  return { name: group.name, tagline: group.tagline, scores: avg, mix };
}

/** Whole percentages that add up to exactly 100 (largest remainder). */
function toPercents(parts: { label: string; value: number }[]): { label: string; percent: number }[] {
  const total = parts.reduce((n, p) => n + p.value, 0) || 1;
  const exact = parts.map((p) => ({ label: p.label, exact: (p.value / total) * 100 }));
  const rounded = exact.map((p) => ({ label: p.label, percent: Math.floor(p.exact), rest: p.exact - Math.floor(p.exact) }));
  let left = 100 - rounded.reduce((n, p) => n + p.percent, 0);
  for (const p of [...rounded].sort((a, b) => b.rest - a.rest)) {
    if (left <= 0) break;
    p.percent += 1;
    left -= 1;
  }
  return rounded.map(({ label, percent }) => ({ label, percent }));
}
