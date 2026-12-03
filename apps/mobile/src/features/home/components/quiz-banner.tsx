import { v2Colors, v2Home, v2Opacity, v2Radii, v2Scrim, v2Space, withAlpha } from '@moment/shared';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, View } from 'react-native';
import { Pill, V2Text } from '@/components/v2';

const BANNER = require('../../../../assets/v2/home/quiz-banner.jpg');
const SCRIM_COLORS = v2Scrim.colors.map((a) => withAlpha(v2Colors.dark, a)) as [string, string, ...string[]];
const SCRIM_LOCATIONS = [...v2Scrim.locations] as [number, number, ...number[]];

/** Quiz banner (1988:3919): lake photo, scrim, "6 min quiz" pill, H4 title and a lime Start key. */
export function QuizBanner({ onPress }: { onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="What's your adventure type? Take the 6 minute quiz"
      style={({ pressed }) => [styles.banner, pressed && styles.pressed]}
    >
      <Image source={BANNER} style={StyleSheet.absoluteFill} contentFit="cover" />
      <LinearGradient colors={SCRIM_COLORS} locations={SCRIM_LOCATIONS} style={StyleSheet.absoluteFill} pointerEvents="none" />
      <Pill label="6 min quiz" variant="lime" style={styles.pill} />
      <View style={styles.bottom}>
        <View style={styles.text}>
          <V2Text variant="h4" color="textOnDark">
            What’s your adventure type?
          </V2Text>
          <V2Text variant="body12Medium" color="mutedOnDark">
            Get trips and groups that fit you
          </V2Text>
        </View>
        <View style={styles.key}>
          <V2Text variant="body14Bold" color="dark">
            Start
          </V2Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  banner: {
    marginHorizontal: v2Space.screenX,
    height: v2Home.quizHeight,
    borderRadius: v2Radii.photo,
    overflow: 'hidden',
    backgroundColor: v2Colors.darkRaised,
  },
  pressed: { opacity: v2Opacity.pressed },
  pill: { position: 'absolute', top: v2Home.quizInset, left: v2Home.quizInset },
  bottom: {
    position: 'absolute',
    left: v2Home.quizInset,
    right: v2Home.quizInset,
    bottom: v2Home.quizInset,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: v2Home.headerToContent,
  },
  text: { flex: 1, gap: v2Home.textGap },
  key: { paddingHorizontal: v2Home.keyX, paddingVertical: v2Home.keyY, borderRadius: v2Radii.buttonSm, backgroundColor: v2Colors.lime },
});
