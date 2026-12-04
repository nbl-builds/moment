import { v2Colors, v2MenuExtras as X, v2Radii, v2Shadows, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { BackButton, Button, V2Text } from '@/components/v2';
import { BUSINESS_SIGNUP_URL } from '@/lib/env';

const RING_OUTER = require('../../assets/v2/menu/business-ring-outer.png');
const RING_INNER = require('../../assets/v2/menu/business-ring-inner.png');
const PHOTO_1 = require('../../assets/v2/menu/business-photo-1.jpg');
const PHOTO_2 = require('../../assets/v2/menu/business-photo-2.png');
const DOT = require('../../assets/v2/menu/business-dot.svg');

const FEATURES = [
  { title: 'Online bookings 24/7', note: 'Customers book and pay while you work' },
  { title: 'Run group trips', note: 'Sell seats, split payments, message travellers' },
  { title: 'Works with Convexa POS', note: 'Bookings and sales in one place' },
];

/**
 * List your business (2016:2811): a sample dashboard card, what Moment
 * Business gives you, and Get started, which opens the business portal sign-up
 * (URL from config, `BUSINESS_SIGNUP_URL`).
 */
export default function ListYourBusinessScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  // The art is drawn for a 348pt box; shrink it on narrow phones.
  const scale = Math.min(1, (width - 2 * v2Space.stack) / X.artBoxWidth);

  const start = async () => {
    if (!BUSINESS_SIGNUP_URL) return showToast('Business sign-up opens soon');
    try {
      await WebBrowser.openBrowserAsync(BUSINESS_SIGNUP_URL);
    } catch {
      showToast('Couldn’t open the business sign-up');
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: v2Space.stack }}
        showsVerticalScrollIndicator={false}
      >
        <BackButton fill="bg" />
        <View style={[styles.artSlot, { height: X.artHeight * scale }]} accessible={false} importantForAccessibility="no-hide-descendants">
          <View style={[styles.art, { transform: [{ scale }] }]}>
            <Image source={RING_OUTER} style={styles.ringOuter} contentFit="contain" />
            <Image source={RING_INNER} style={styles.ringInner} contentFit="contain" />
            <View style={styles.statCard}>
              <V2Text variant="body12Medium" color="mutedOnDark">
                Today’s bookings
              </V2Text>
              <V2Text variant="h1" color="lime">
                14
              </V2Text>
              <V2Text variant="body14Bold" color="textOnDark">
                + Rs 38,500
              </V2Text>
            </View>
            <Image source={PHOTO_1} style={styles.photoLarge} contentFit="cover" />
            <Image source={PHOTO_2} style={styles.photoSmall} contentFit="cover" />
            <View style={styles.chip}>
              <Image source={DOT} style={styles.dot} />
              <V2Text variant="body12Bold" color="dark">
                New booking · 3:00 PM
              </V2Text>
            </View>
          </View>
        </View>

        <View style={styles.content}>
          <V2Text variant="h1" color="dark" align="center" accessibilityRole="header">
            Grow with Moment Business
          </V2Text>
          <V2Text variant="body14Medium" color="muted" align="center">
            For shops, solo pros and tour companies. Free to list, you only pay when you get booked.
          </V2Text>
          <View style={styles.features}>
            {FEATURES.map((f) => (
              <View key={f.title} style={styles.feature} accessible accessibilityLabel={`${f.title}. ${f.note}`}>
                <View style={styles.check}>
                  <V2Text variant="body12Bold" color="dark">
                    ✓
                  </V2Text>
                </View>
                <View style={styles.text}>
                  <V2Text variant="body15Bold" color="dark">
                    {f.title}
                  </V2Text>
                  <V2Text variant="body12Medium" color="muted">
                    {f.note}
                  </V2Text>
                </View>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + v2Space.titleBottom }]}>
        <Button label="Get started" shape="pill" fullWidth onPress={() => void start()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.card },
  artSlot: { marginTop: X.artTop, alignItems: 'center', justifyContent: 'flex-start' },
  art: { width: X.artBoxWidth, height: X.artHeight, transformOrigin: 'top' },
  ringOuter: { position: 'absolute', left: X.ringOuterX, top: 0, width: X.artWidth, height: X.artHeight },
  ringInner: { position: 'absolute', left: X.ringInnerX, top: X.ringInnerY, width: X.ringInnerWidth, height: X.ringInnerHeight },
  statCard: {
    position: 'absolute',
    left: X.statCardX,
    top: X.statCardY,
    width: X.statCardWidth,
    gap: X.statCardGap,
    padding: X.statCardPadding,
    borderRadius: X.statCardRadius,
    backgroundColor: v2Colors.dark,
    ...v2Shadows.float,
  },
  photoLarge: {
    position: 'absolute',
    left: 0,
    top: X.photoLargeY,
    width: X.photoLarge,
    height: X.photoLarge,
    borderRadius: X.photoLargeRadius,
    ...v2Shadows.avatar,
  },
  photoSmall: {
    position: 'absolute',
    left: X.photoSmallX,
    top: X.photoSmallY,
    width: X.photoSmall,
    height: X.photoSmall,
    borderRadius: v2Radii.round,
    borderWidth: X.photoBorder,
    borderColor: v2Colors.card,
    ...v2Shadows.avatar,
  },
  chip: {
    position: 'absolute',
    left: X.bookingChipX,
    top: X.bookingChipY,
    flexDirection: 'row',
    alignItems: 'center',
    gap: X.chipGap,
    paddingHorizontal: X.chipX,
    paddingVertical: X.chipY,
    borderRadius: X.chipRadius,
    backgroundColor: v2Colors.card,
    ...v2Shadows.float,
  },
  dot: { width: X.dot, height: X.dot },
  content: { marginTop: X.artBottom, gap: v2Space.stack },
  features: { gap: X.featureGap, paddingTop: X.featureGap },
  feature: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.rowGap,
    paddingHorizontal: X.featureX,
    paddingVertical: X.featureY,
    borderRadius: X.featureRadius,
    backgroundColor: v2Colors.bg,
  },
  check: { width: X.check, height: X.check, borderRadius: X.checkRadius, alignItems: 'center', justifyContent: 'center', backgroundColor: v2Colors.lime },
  text: { flex: 1, gap: v2Space.lineGap },
  footer: { paddingHorizontal: v2Space.screenX, paddingTop: v2Space.stack },
});
