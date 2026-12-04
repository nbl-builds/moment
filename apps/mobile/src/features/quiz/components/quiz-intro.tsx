import { adventureQuiz, typeByCode, v2Colors, v2Opacity, v2Quiz, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { ScreenStatusBar } from '@/lib/status-bar';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, V2Text } from '@/components/v2';
import { QUIZ_INTRO_PHOTO } from '../images';
import { TypeBadge } from './type-badge';

/** The three badges previewed on the intro (1981:3584). */
const PREVIEW = ['TNSF', 'TNSP', 'CUSF'].map((code) => typeByCode(code)).filter((t) => t !== undefined);

export interface QuizIntroProps {
  onStart: () => void;
  onLater: () => void;
  /** Questions already answered (a paused quiz): the button says Continue. */
  answered: number;
}

/** Quiz: Intro (1981:3552). Dark, lake photo fading into the page, three stat tiles, lime "Start the quiz". */
export function QuizIntro({ onStart, onLater, answered }: QuizIntroProps) {
  const insets = useSafeAreaInsets();
  const total = adventureQuiz.questions.length;
  const stats = [
    { value: `${adventureQuiz.minutes} min`, label: 'to finish' },
    { value: String(total), label: 'questions' },
    { value: String(adventureQuiz.types.length), label: 'types' },
  ];

  return (
    <View style={styles.screen}>
      <ScreenStatusBar style="light" />
      <View style={styles.photo}>
        <Image source={QUIZ_INTRO_PHOTO} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityIgnoresInvertColors />
        <LinearGradient
          colors={v2Quiz.introScrim.alphas.map((a) => withAlpha(v2Quiz.introScrim.color, a)) as [string, string, ...string[]]}
          locations={v2Quiz.introScrim.locations as unknown as [number, number, ...number[]]}
          style={StyleSheet.absoluteFill}
        />
      </View>

      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + v2Quiz.introBadgesTop, paddingBottom: insets.bottom + v2Sizes.stickyBarSpace }]} showsVerticalScrollIndicator={false}>
        <View style={styles.badges} accessible accessibilityLabel="Adventure type badges">
          {PREVIEW.map((t, i) => (
            <TypeBadge key={t.code} initials={t.initials} size={v2Quiz.badgeIntro} style={[i > 0 && styles.overlap, { zIndex: PREVIEW.length - i }]} />
          ))}
        </View>
        <View style={styles.copy}>
          <V2Text variant="h1" color="textOnDark" accessibilityRole="header">
            Discover your adventure type
          </V2Text>
          <V2Text variant="body14Medium" color="mutedOnDark">
            Answer honestly. There are no wrong answers, and every type is a great one. We use it to pick trips, pros and groups that fit you.
          </V2Text>
          <View style={styles.tiles}>
            {stats.map((s) => (
              <View key={s.label} style={styles.tile} accessible accessibilityLabel={`${s.value} ${s.label}`}>
                <V2Text variant="h3" color="lime">
                  {s.value}
                </V2Text>
                <V2Text variant="body12Medium" color="mutedOnDark">
                  {s.label}
                </V2Text>
              </View>
            ))}
          </View>
          <View style={styles.pause}>
            <View style={styles.dot} />
            <V2Text variant="body14SemiBold" color="textOnDark" style={styles.flex}>
              {answered > 0 ? `You answered ${answered} of ${total}. Pick up where you left off.` : 'Pause anytime. We save your answers.'}
            </V2Text>
          </View>
        </View>
      </ScrollView>

      <Pressable
        onPress={onLater}
        accessibilityRole="button"
        accessibilityLabel="Later"
        hitSlop={8}
        style={({ pressed }) => [styles.later, { top: insets.top + v2Quiz.laterTop }, pressed && styles.pressed]}
      >
        <V2Text variant="body14Bold" color="textOnDark">
          Later
        </V2Text>
      </Pressable>

      <View style={[styles.footer, { paddingBottom: insets.bottom + v2Space.titleBottom }]}>
        <Button label={answered > 0 ? 'Continue the quiz' : 'Start the quiz'} variant="lime" onPress={onStart} />
      </View>
    </View>
  );
}

/** "#121617" + 0.35 -> "rgba(18,22,23,0.35)". */
function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.dark },
  photo: { position: 'absolute', top: 0, left: 0, right: 0, height: v2Quiz.introPhoto, overflow: 'hidden' },
  content: { paddingHorizontal: v2Space.screenX },
  badges: { flexDirection: 'row' },
  overlap: { marginLeft: -v2Quiz.badgeIntroOverlap },
  copy: { marginTop: v2Quiz.introBadgesToCopy, gap: v2Quiz.introGap },
  tiles: { flexDirection: 'row', gap: v2Quiz.introTileGap },
  tile: {
    flex: 1,
    padding: v2Quiz.introTilePadding,
    gap: v2Space.lineGap,
    borderRadius: v2Quiz.introTileRadius,
    backgroundColor: v2Colors.darkRaised,
  },
  pause: { flexDirection: 'row', alignItems: 'center', gap: v2Quiz.introDotGap },
  dot: { width: v2Quiz.introDot, height: v2Quiz.introDot, borderRadius: v2Radii.round, backgroundColor: v2Colors.lime },
  flex: { flex: 1 },
  later: {
    position: 'absolute',
    right: v2Space.screenX,
    paddingHorizontal: v2Quiz.laterX,
    paddingVertical: v2Quiz.laterY,
    borderRadius: v2Quiz.laterRadius,
    backgroundColor: v2Quiz.laterFill,
  },
  pressed: { opacity: v2Opacity.pressed },
  footer: { position: 'absolute', left: v2Space.screenX, right: v2Space.screenX, bottom: 0 },
});
