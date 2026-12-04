import type { ImageSource } from 'expo-image';
import { api } from '@/lib/api';

/**
 * Photos the quiz data file can name as `asset:<name>` (bundled, so they show
 * offline). The data file can also use any https:// or storage:// URL, which
 * needs no code change.
 */
const ASSETS: Record<string, number> = {
  'forest-cabin': require('../../../assets/v2/quiz/forest-cabin.jpg'),
  'old-town': require('../../../assets/v2/quiz/old-town.jpg'),
  'beach-hut': require('../../../assets/v2/quiz/beach-hut.jpg'),
  'mountain-lake': require('../../../assets/v2/quiz/mountain-lake.jpg'),
  'old-town-walk': require('../../../assets/v2/quiz/old-town-walk.jpg'),
  'open-coast': require('../../../assets/v2/quiz/open-coast.jpg'),
  'q1-hike': require('../../../assets/v2/quiz/q1-hike.jpg'),
  'q1-party': require('../../../assets/v2/quiz/q1-party.jpg'),
  'q1-relax': require('../../../assets/v2/quiz/q1-relax.jpg'),
  'q1-risks': require('../../../assets/v2/quiz/q1-risks.jpg'),
  'q1-shop': require('../../../assets/v2/quiz/q1-shop.jpg'),
  'q2-camping': require('../../../assets/v2/quiz/q2-camping.jpg'),
  'q2-club': require('../../../assets/v2/quiz/q2-club.jpg'),
  'q2-home': require('../../../assets/v2/quiz/q2-home.jpg'),
  'q2-jumping': require('../../../assets/v2/quiz/q2-jumping.jpg'),
  'q2-yacht': require('../../../assets/v2/quiz/q2-yacht.jpg'),
};

/** Intro photo (1981:3553). */
export const QUIZ_INTRO_PHOTO = ASSETS['mountain-lake']!;

export function quizImage(ref: string): ImageSource | number | null {
  if (ref.startsWith('asset:')) return ASSETS[ref.slice('asset:'.length)] ?? null;
  const uri = api.media.url(ref);
  return uri ? { uri } : null;
}
