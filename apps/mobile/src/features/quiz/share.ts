import { Share } from 'react-native';
import type { QuizResultV2 } from './queries';

/** Share my type (Result 1982:3734, Adventure stats "Share badge" 1983:3846). */
export function shareType(result: QuizResultV2) {
  void Share.share({ message: `I'm a ${result.type.name} on Moment. ${result.type.description} What's your adventure type?` });
}
