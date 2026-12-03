import { v2Colors, v2Onboarding as O, v2Radii, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import { StyleSheet, View, type ViewProps } from 'react-native';
import { V2Text } from '@/components/v2';

// Splash (App Design 2 2005:3365): dark, the lime logo badge centred inside two
// dashed orbits, "Moment" and the tagline below, two lime dots. The native
// splash (app.json) shows the same badge PNG at the same size and place, so the
// hand-off only adds the orbits and text.

const BADGE = require('../../assets/images/splash-badge.png');
const ORBIT_OUTER = require('../../assets/v2/onboarding/splash-orbit-outer-360.png');
const ORBIT_INNER = require('../../assets/v2/onboarding/splash-orbit-inner-240.png');

export function BrandSplash({ onLayout }: Pick<ViewProps, 'onLayout'>) {
  return (
    <View style={styles.container} onLayout={onLayout} accessibilityLabel="Moment" accessibilityRole="image">
      <View style={styles.center}>
        <Image source={ORBIT_OUTER} style={[styles.abs, styles.orbitOuter]} contentFit="contain" />
        <Image source={ORBIT_INNER} style={[styles.abs, styles.orbitInner]} contentFit="contain" />
        {/* Lime dots at (60, 240) and (360, 700) in the frame: offsets from its centre (214, 463). */}
        <View style={[styles.abs, styles.dot, { width: 10, height: 10, transform: [{ translateX: -154 }, { translateY: -223 }] }]} />
        <View style={[styles.abs, styles.dot, { width: 14, height: 14, transform: [{ translateX: 146 }, { translateY: 237 }] }]} />
        <Image source={BADGE} style={styles.badge} contentFit="contain" />
        <V2Text variant="h2" color="textOnDark" align="center" style={[styles.abs, styles.title]}>
          Moment
        </V2Text>
        <V2Text variant="body14Medium" color="mutedOnDark" align="center" style={[styles.abs, styles.tagline]}>
          Book it. Plan it. Go together.
        </V2Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFill,
    backgroundColor: v2Colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // A zero-size point at the screen centre; everything is placed around it.
  center: { width: O.splashBadge, height: O.splashBadge, alignItems: 'center', justifyContent: 'center' },
  abs: { position: 'absolute' },
  orbitOuter: { width: O.splashOrbitOuter, height: O.splashOrbitOuter },
  orbitInner: { width: O.splashOrbitInner, height: O.splashOrbitInner },
  dot: { borderRadius: v2Radii.round, backgroundColor: v2Colors.lime },
  badge: { width: O.splashBadge, height: O.splashBadge },
  title: { top: O.splashBadge / 2 + O.splashTitleOffset, width: O.splashOrbitOuter },
  tagline: { top: O.splashBadge / 2 + O.splashTaglineOffset, width: O.splashOrbitOuter, paddingHorizontal: v2Space.screenX },
});
