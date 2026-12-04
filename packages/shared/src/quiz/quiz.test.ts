import { describe, expect, it } from 'vitest';
import {
  adventureLevel,
  adventureQuiz,
  biggestDrift,
  groupPersonality,
  leaning,
  minutesLeft,
  scoreAnswers,
  scoresForType,
  secondSide,
  sectionQuestions,
  SPECTRUM_KEYS,
  typeByCode,
  typeCode,
  typeForScores,
  type QuizAnswers,
  type QuizScores,
} from './index';

/** Answers that lean all the way to one side on every question of a section. */
function leanAll(side: 'left' | 'right'): QuizAnswers {
  const answers: QuizAnswers = {};
  for (const q of adventureQuiz.questions) {
    if (q.kind === 'statement') answers[q.id] = (q.toward === side) === true ? 1 : 7;
    else {
      const weights = q.choices.map((c) => c.weight);
      const target = side === 'left' ? Math.max(...weights) : Math.min(...weights);
      answers[q.id] = weights.indexOf(target);
    }
  }
  return answers;
}

describe('adventure-quiz.json', () => {
  it('has about 40 questions in four sections', () => {
    expect(adventureQuiz.questions.length).toBeGreaterThanOrEqual(36);
    expect(adventureQuiz.questions.length).toBeLessThanOrEqual(44);
    for (const key of SPECTRUM_KEYS) expect(sectionQuestions(key).length).toBeGreaterThan(0);
  });

  it('has 16 types with unique initials, still marked as not approved', () => {
    expect(new Set(adventureQuiz.types.map((t) => t.initials)).size).toBe(16);
    expect(adventureQuiz.namesApproved).toBe(false);
  });

  it('uses no em dashes in copy', () => {
    expect(JSON.stringify(adventureQuiz)).not.toContain('—');
  });
});

describe('scoring', () => {
  it('scores all-left and all-right answers at the ends', () => {
    expect(scoreAnswers(leanAll('left'))).toEqual({ pace: 100, setting: 100, company: 100, style: 100 });
    expect(scoreAnswers(leanAll('right'))).toEqual({ pace: 0, setting: 0, company: 0, style: 0 });
  });

  it('scores neutral statements at 50 and leaves unanswered spectrums out', () => {
    const answers: QuizAnswers = {};
    for (const q of sectionQuestions('pace')) if (q.kind === 'statement') answers[q.id] = 4;
    expect(scoreAnswers(answers)).toEqual({ pace: 50 });
  });

  it('turns scores into the matching type', () => {
    expect(typeCode({ pace: 78, setting: 70, company: 64, style: 42 })).toBe('TNSF');
    expect(typeForScores({ pace: 78, setting: 70, company: 64, style: 42 }).name).toBe('Wild Wanderer');
    expect(typeByCode('cubp')?.initials).toBe('FO');
  });

  it('reaches every one of the 16 types', () => {
    const reached = new Set<string>();
    for (let mask = 0; mask < 16; mask++) {
      const answers: QuizAnswers = {};
      const left = leanAll('left');
      const right = leanAll('right');
      SPECTRUM_KEYS.forEach((key, i) => {
        for (const q of sectionQuestions(key)) answers[q.id] = (mask >> i) & 1 ? right[q.id]! : left[q.id]!;
      });
      reached.add(typeCode(scoreAnswers(answers) as QuizScores));
    }
    expect(reached.size).toBe(16);
  });

  it('describes a lean as the stronger side', () => {
    expect(leaning('style', 42)).toEqual({ side: 'right', label: 'Spontaneous', percent: 58 });
    expect(leaning('pace', 50)).toEqual({ side: 'left', label: 'Thrill', percent: 50 });
  });
});

describe('adjusting', () => {
  const ww: QuizScores = { pace: 78, setting: 70, company: 64, style: 42 };

  it('finds the second side by flipping the weakest spectrum', () => {
    expect(secondSide(ww)).toEqual({ type: typeByCode('TNSP'), percent: 42 });
  });

  it('moves scores onto a picked type and keeps their strength', () => {
    expect(scoresForType('CNSF', ww)).toEqual({ pace: 22, setting: 70, company: 64, style: 42 });
    expect(typeCode(scoresForType('TNSP', { ...ww, style: 50 }))).toBe('TNSP');
    expect(typeCode(scoresForType('TNSF', { ...ww, style: 50 }))).toBe('TNSF');
  });

  it('reports the biggest drift between two results', () => {
    expect(biggestDrift({ ...ww, style: 45 }, ww)).toEqual({ key: 'style', toward: 'Planner', points: 3 });
    expect(biggestDrift(ww, ww)).toBeNull();
  });
});

describe('stats and groups', () => {
  it('levels up every 250 XP', () => {
    expect(adventureLevel({ hasType: true, bookings: 11, trips: 6, reviews: 4 })).toEqual({ level: 5, xp: 1170, toNext: 80 });
    expect(adventureLevel({ hasType: false, bookings: 0, trips: 0, reviews: 0 })).toEqual({ level: 1, xp: 0, toNext: 250 });
  });

  it('estimates minutes left', () => {
    expect(minutesLeft(adventureQuiz.questions.length)).toBe(adventureQuiz.minutes);
    expect(minutesLeft(1)).toBe(1);
  });

  it('builds a group type and a mix that adds up to 100', () => {
    const g = groupPersonality([
      { pace: 80, setting: 72, company: 40, style: 45 },
      { pace: 60, setting: 30, company: 30, style: 70 },
      { pace: 70, setting: 80, company: 45, style: 30 },
    ]);
    expect(g?.name).toBe('Mountain Foodies');
    expect(g?.mix.reduce((n, m) => n + m.percent, 0)).toBe(100);
    expect(g?.mix[0]?.label).toBe('Thrill and nature');
    expect(groupPersonality([])).toBeNull();
  });
});
