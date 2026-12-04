import { v2Colors, v2MenuExtras as X, v2Recommend as R, v2Shadows, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, V2Text } from '@/components/v2';

const RING_OUTER = require('../../../assets/v2/menu/feedback-ring-outer.png');
const RING_INNER = require('../../../assets/v2/menu/feedback-ring-inner.png');

/** "F-6 Markaz, Islamabad" -> "F-6 Markaz" (the card is short; the city is implied). */
const shortArea = (area: string) => area.split(',')[0]?.trim() ?? area;

/**
 * Recommend a place: thanks (2010:2667). The place card inside the dashed
 * rings, then Sounds good (back to where Recommend started) or Recommend another.
 * The card shows the name's first letter: there is no photo of a recommended place.
 */
export default function RecommendThanksScreen() {
  const insets = useSafeAreaInsets();
  const { name = '', category = '', area = '' } = useLocalSearchParams<{ name?: string; category?: string; area?: string }>();
  const meta = [category, shortArea(area)].filter(Boolean).join(' · ');

  return (
    <View style={[styles.screen, { paddingTop: insets.top + X.doneArtTop, paddingBottom: insets.bottom + v2Space.titleBottom }]}>
      <View style={styles.art}>
        <Image source={RING_OUTER} style={styles.ringOuter} contentFit="contain" />
        <Image source={RING_INNER} style={styles.ringInner} contentFit="contain" />
        <View style={styles.card} accessible accessibilityLabel={`${name}${meta ? `, ${meta}` : ''}, sent`}>
          <View style={styles.photo}>
            <V2Text variant="h3" color="dark">
              {(name.trim()[0] ?? '?').toUpperCase()}
            </V2Text>
          </View>
          <View style={styles.cardText}>
            <V2Text variant="body14Bold" color="dark" numberOfLines={1}>
              {name}
            </V2Text>
            {meta ? (
              <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
                {meta}
              </V2Text>
            ) : null}
          </View>
          <View style={styles.tick}>
            <V2Text variant="body12Bold" color="dark">
              ✓
            </V2Text>
          </View>
        </View>
      </View>
      <View style={styles.text}>
        <V2Text variant="h1" color="dark" align="center" accessibilityRole="header">
          Thanks for the tip!
        </V2Text>
        <V2Text variant="body14Medium" color="muted" align="center">
          Our team reviews every recommendation. We’ll let you know when they join Moment.
        </V2Text>
      </View>
      <View style={styles.flex} />
      <View style={styles.buttons}>
        {/* Stack: [where Recommend started, Type, Thanks]. */}
        <Button label="Sounds good" shape="pill" fullWidth onPress={() => (router.canDismiss() ? router.dismiss(2) : router.replace('/profile'))} />
        <Button label="Recommend another" shape="pill" variant="grey" fullWidth onPress={() => (router.canGoBack() ? router.back() : router.replace('/recommend'))} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.card },
  flex: { flex: 1 },
  art: { alignSelf: 'center', width: X.ringOuter, height: X.ringOuter, alignItems: 'center', justifyContent: 'center' },
  ringOuter: { position: 'absolute', width: X.ringOuter, height: X.ringOuter },
  ringInner: { position: 'absolute', width: X.ringInner, height: X.ringInner },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: R.cardGap,
    maxWidth: X.ringOuter,
    padding: R.cardPadding,
    borderRadius: R.cardRadius,
    backgroundColor: v2Colors.card,
    ...v2Shadows.float,
  },
  photo: {
    width: R.cardPhoto,
    height: R.cardPhoto,
    borderRadius: R.cardPhotoRadius,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.limeSoft,
  },
  cardText: { flexShrink: 1, gap: v2Space.lineGap },
  tick: { width: R.cardTick, height: R.cardTick, borderRadius: R.cardTick / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: v2Colors.lime },
  text: { marginTop: X.doneTextTop, gap: v2Space.stack, paddingHorizontal: v2Space.screenX },
  buttons: { gap: R.buttonGap, paddingHorizontal: v2Space.screenX },
});
