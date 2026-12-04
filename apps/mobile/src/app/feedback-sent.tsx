import { v2Colors, v2MenuExtras as X, v2Shadows, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, V2Text } from '@/components/v2';
import { useMyProfile } from '@/features/auth/use-session';

const RING_OUTER = require('../../assets/v2/menu/feedback-ring-outer.png');
const RING_INNER = require('../../assets/v2/menu/feedback-ring-inner.png');

/** Feedback sent (2016:2703): dashed rings around a lime tick, "Thanks, Nabeel", Back to menu. */
export default function FeedbackSentScreen() {
  const insets = useSafeAreaInsets();
  const first = useMyProfile().data?.profile.display_name?.trim().split(/\s+/)[0];

  return (
    <View style={[styles.screen, { paddingTop: insets.top + X.doneArtTop, paddingBottom: insets.bottom + v2Space.titleBottom }]}>
      <View style={styles.art} accessible={false}>
        <Image source={RING_OUTER} style={styles.ringOuter} contentFit="contain" />
        <Image source={RING_INNER} style={styles.ringInner} contentFit="contain" />
        <View style={styles.tile}>
          <V2Text variant="h1" color="dark">
            ✓
          </V2Text>
        </View>
      </View>
      <View style={styles.text}>
        <V2Text variant="h1" color="dark" align="center" accessibilityRole="header">
          {first ? `Thanks, ${first}` : 'Thank you'}
        </V2Text>
        <V2Text variant="body14Medium" color="muted" align="center">
          Your feedback goes straight to the team building Moment.
        </V2Text>
      </View>
      <View style={styles.flex} />
      <Button label="Back to menu" shape="pill" fullWidth onPress={() => router.dismissTo('/profile')} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.card },
  flex: { flex: 1 },
  art: { alignSelf: 'center', width: X.ringOuter, height: X.ringOuter, alignItems: 'center', justifyContent: 'center' },
  ringOuter: { position: 'absolute', width: X.ringOuter, height: X.ringOuter },
  ringInner: { position: 'absolute', width: X.ringInner, height: X.ringInner },
  tile: {
    width: X.doneTile,
    height: X.doneTile,
    borderRadius: X.doneTileRadius,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.lime,
    ...v2Shadows.float,
  },
  text: { marginTop: X.doneTextTop, gap: v2Space.stack, paddingHorizontal: v2Space.screenX },
  button: { marginHorizontal: v2Space.screenX },
});
