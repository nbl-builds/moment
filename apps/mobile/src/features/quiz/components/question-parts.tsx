import { STATEMENT_POINTS, v2Colors, v2Opacity, v2Quiz, v2Radii, v2Space, type QuizQuestionV2 } from '@moment/shared';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { BackButton, StepProgress, V2Text } from '@/components/v2';
import { quizImage } from '../images';

export interface QuizHeaderProps {
  onBack: () => void;
  /** Sections finished, and how far into the current one (0 to 1). */
  section: number;
  partial: number;
  caption: string;
  timeLeft: string;
}

/** Back button and "Quiz progress" (1981:3641): four section bars, finished ones lime. */
export function QuizHeader({ onBack, section, partial, caption, timeLeft }: QuizHeaderProps) {
  return (
    <View style={styles.header}>
      <BackButton onPress={onBack} />
      <StepProgress steps={4} done={section} partial={partial} doneTone="lime" captionLeft={caption} captionRight={timeLeft} style={styles.progress} />
    </View>
  );
}

/** Small lime pill naming the section (Pill/Pace 1981:3652). */
function SectionPill({ label }: { label: string }) {
  return (
    <View style={styles.pill}>
      <V2Text variant="body12Bold" color="dark">
        {label}
      </V2Text>
    </View>
  );
}

type Statement = Extract<QuizQuestionV2, { kind: 'statement' }>;
type Picture = Extract<QuizQuestionV2, { kind: 'picture' }>;

/** Spoken labels for the 7 points, Agree first (left). */
const POINT_LABELS = ['Strongly agree', 'Agree', 'Slightly agree', 'Neutral', 'Slightly disagree', 'Disagree', 'Strongly disagree'];

export interface StatementQuestionProps {
  question: Statement;
  sectionLabel: string;
  /** 1 (strongly agree) to 7. */
  value: number | undefined;
  onPick: (value: number) => void;
  /** The next question's text, faded ("Up next"). */
  upNext?: string;
}

/** Quiz: Statement question (1981:3613): the statement card, the 7-point Agree / Disagree scale and "Up next". */
export function StatementQuestion({ question, sectionLabel, value, onPick, upNext }: StatementQuestionProps) {
  return (
    <View>
      <View style={styles.card}>
        <SectionPill label={sectionLabel} />
        <V2Text variant="h2" color="dark" accessibilityRole="header">
          {question.text}
        </V2Text>
        <V2Text variant="body14Medium" color="muted">
          Go with your first instinct.
        </V2Text>
      </View>

      <View style={styles.scale}>
        <View style={styles.points} accessibilityRole="radiogroup">
          {v2Quiz.scaleSizes.slice(0, STATEMENT_POINTS).map((size, i) => {
            const point = i + 1;
            const selected = value === point;
            const mid = (STATEMENT_POINTS + 1) / 2;
            const ring = point < mid ? v2Colors.dark : point > mid ? v2Colors.orangeRing : v2Colors.outlineBorder;
            return (
              <Pressable
                key={point}
                onPress={() => onPick(point)}
                hitSlop={6}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={POINT_LABELS[i]}
                style={({ pressed }) => [
                  styles.point,
                  { width: size, height: size },
                  selected
                    ? styles.pointSelected
                    : { borderColor: ring, backgroundColor: point === mid ? v2Colors.bg : v2Colors.card },
                  pressed && styles.pressed,
                ]}
              >
                {selected ? (
                  <V2Text variant="body14Bold" color="lime">
                    ✓
                  </V2Text>
                ) : null}
              </Pressable>
            );
          })}
        </View>
        <View style={styles.scaleLabels} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <V2Text variant="body14Bold" color="dark">
            Agree
          </V2Text>
          <V2Text variant="body12Medium" color="muted">
            Neutral
          </V2Text>
          <V2Text variant="body14Bold" color="orangeText">
            Disagree
          </V2Text>
        </View>
      </View>

      {upNext ? (
        <View style={styles.next} accessibilityLabel={`Up next: ${upNext}`}>
          <V2Text variant="body12Bold" color="muted">
            Up next
          </V2Text>
          <V2Text variant="body16Bold" color="dark">
            {upNext}
          </V2Text>
        </View>
      ) : null}
    </View>
  );
}

export interface PictureQuestionProps {
  question: Picture;
  sectionLabel: string;
  value: number | undefined;
  onPick: (index: number) => void;
}

/** Quiz: Picture question (1981:3674): 2 x 2 photo choices; the picked one turns dark with a lime check. */
export function PictureQuestion({ question, sectionLabel, value, onPick }: PictureQuestionProps) {
  const { width } = useWindowDimensions();
  const cardWidth = (width - v2Space.screenX * 2 - v2Quiz.choiceGap) / 2;
  return (
    <View>
      <View style={styles.pictureTitle}>
        <SectionPill label={sectionLabel} />
        <V2Text variant="h2" color="dark" accessibilityRole="header">
          {question.text}
        </V2Text>
        <V2Text variant="body14Medium" color="muted">
          Pick one. Tap again to change.
        </V2Text>
      </View>
      <View style={styles.choices} accessibilityRole="radiogroup">
        {question.choices.map((c, i) => {
          const selected = value === i;
          const source = quizImage(c.image);
          return (
            <Pressable
              key={c.label}
              onPress={() => onPick(i)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              accessibilityLabel={c.label}
              style={({ pressed }) => [styles.choice, { width: cardWidth }, selected && styles.choiceSelected, pressed && styles.pressed]}
            >
              <View style={{ height: cardWidth * v2Quiz.choicePhotoRatio }}>
                {source ? <Image source={source} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}
                {selected ? (
                  <View style={styles.check}>
                    <V2Text variant="body14Bold" color="dark">
                      ✓
                    </V2Text>
                  </View>
                ) : null}
              </View>
              <View style={styles.choiceLabel}>
                <V2Text variant="body14Bold" color={selected ? 'lime' : 'dark'}>
                  {c.label}
                </V2Text>
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start' },
  progress: { flex: 1, marginLeft: v2Quiz.progressLeft, marginRight: v2Quiz.progressRight - v2Space.screenX, marginTop: v2Quiz.progressTop },
  pill: {
    alignSelf: 'flex-start',
    paddingHorizontal: v2Quiz.pillX,
    paddingVertical: v2Quiz.pillY,
    borderRadius: v2Radii.pill,
    backgroundColor: v2Colors.limeSoft,
  },
  card: {
    gap: v2Quiz.cardGap,
    paddingHorizontal: v2Quiz.cardX,
    paddingVertical: v2Quiz.cardY,
    borderRadius: v2Quiz.cardRadius,
    backgroundColor: v2Colors.card,
  },
  scale: { marginTop: v2Quiz.scaleTop, gap: v2Quiz.scaleLabelsGap },
  points: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  point: {
    borderRadius: v2Radii.round,
    borderWidth: v2Quiz.scaleRing,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointSelected: { backgroundColor: v2Colors.dark, borderColor: v2Colors.dark },
  scaleLabels: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  next: {
    marginTop: v2Quiz.nextTop,
    opacity: v2Quiz.nextOpacity,
    gap: v2Quiz.nextGap,
    paddingHorizontal: v2Quiz.nextX,
    paddingVertical: v2Quiz.nextY,
    borderRadius: v2Quiz.nextRadius,
    backgroundColor: v2Colors.card,
  },
  pictureTitle: { gap: v2Quiz.pictureTitleGap },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: v2Quiz.choiceGap, marginTop: v2Quiz.choicesTop },
  choice: { borderRadius: v2Quiz.choiceRadius, overflow: 'hidden', backgroundColor: v2Colors.card },
  choiceSelected: { backgroundColor: v2Colors.dark },
  check: {
    position: 'absolute',
    top: v2Quiz.choiceCheckInset,
    right: v2Quiz.choiceCheckInset,
    width: v2Quiz.choiceCheck,
    height: v2Quiz.choiceCheck,
    borderRadius: v2Radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.lime,
  },
  choiceLabel: { padding: v2Quiz.choicePadding },
  pressed: { opacity: v2Opacity.pressed },
});
