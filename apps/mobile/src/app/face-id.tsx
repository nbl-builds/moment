import { v2Auth, v2Colors, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, V2Text } from '@/components/v2';
import { HeroBadge } from '@/features/auth/auth-parts';
import { enableBiometricSignIn, enableDevicePasscode } from '@/features/auth/biometrics';
import { HOME_WITH_PERMISSIONS, resetTo } from '@/features/auth/sign-in-flow';

const RING_OUTER = require('../../assets/v2/auth/faceid-ring-outer.png');
const RING_INNER = require('../../assets/v2/auth/faceid-ring-inner.png');

/** Face ID (App Design 2 2009:3308): Face ID, the device passcode, or skip. */
export default function FaceIdScreen() {
  const insets = useSafeAreaInsets();
  const [busy, setBusy] = useState<'faceid' | 'passcode' | null>(null);

  const next = () => resetTo(HOME_WITH_PERMISSIONS);

  const onFaceId = async () => {
    setBusy('faceid');
    try {
      const result = await enableBiometricSignIn();
      if (result.status === 'enabled') return next();
      if (result.status === 'cancelled') return;
      const [title, message] =
        result.status === 'failed'
          ? ['Could not turn on Face ID', `Please try again later (${result.error}).`]
          : result.status === 'not_enrolled'
            ? ['Face ID is not set up', 'Set up Face ID in your phone’s Settings, or use your passcode instead.']
            : ['Face ID is not available', 'This phone does not support Face ID. You can use your passcode instead.'];
      Alert.alert(title, message);
    } finally {
      setBusy(null);
    }
  };

  const onPasscode = async () => {
    setBusy('passcode');
    try {
      const result = await enableDevicePasscode();
      if (result.status === 'enabled') return next();
      if (result.status === 'cancelled') return;
      if (result.status === 'failed') Alert.alert('Could not use your passcode', `Please try again later (${result.error}).`);
      else Alert.alert('No passcode on this phone', 'Set a passcode in your phone’s Settings first, or skip for now.');
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, v2Auth.bottom) }]}>
      <Pressable onPress={next} hitSlop={10} accessibilityRole="button" style={styles.skip}>
        <V2Text variant="body14Bold" color="muted">
          Skip for now
        </V2Text>
      </Pressable>

      <View style={styles.hero} accessible={false}>
        <Image source={RING_OUTER} style={styles.ringOuter} contentFit="contain" />
        <Image source={RING_INNER} style={styles.ringInner} contentFit="contain" />
        <HeroBadge icon="v2-eye-scanner" />
      </View>

      <View style={styles.text}>
        <V2Text variant="h1" color="dark" align="center" accessibilityRole="header">
          Sign in with a glance
        </V2Text>
        <V2Text variant="body14Medium" color="muted" align="center">
          Use Face ID or a passcode to open Moment quickly. Skip it if you share this phone.
        </V2Text>
      </View>

      <View style={styles.buttons}>
        <Button label="Turn on Face ID" shape="pill" fullWidth loading={busy === 'faceid'} disabled={busy !== null} onPress={() => void onFaceId()} />
        <Button
          label="Use a passcode instead"
          variant="outline"
          shape="pill"
          fullWidth
          loading={busy === 'passcode'}
          disabled={busy !== null}
          onPress={() => void onPasscode()}
        />
      </View>
    </View>
  );
}

// Rings 300 and 220 centred on the badge (centre y300); text at y500; buttons end at the bottom.
const RING_PAD = (v2Auth.ringOuter - v2Auth.badge) / 2;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.card, paddingHorizontal: v2Space.screenX },
  skip: { alignSelf: 'flex-end', marginTop: v2Auth.skipTop },
  hero: {
    alignSelf: 'center',
    width: v2Auth.ringOuter,
    height: v2Auth.ringOuter,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: v2Auth.faceIdRingTop,
  },
  ringOuter: { position: 'absolute', width: v2Auth.ringOuter, height: v2Auth.ringOuter },
  ringInner: { position: 'absolute', width: v2Auth.ringInner, height: v2Auth.ringInner },
  // Title at y500: 140 below the badge, 50 below the outer ring.
  text: { marginTop: v2Auth.faceIdBadgeToTitle - RING_PAD, gap: v2Auth.heroTextGap },
  buttons: { marginTop: 'auto', gap: v2Auth.stackGap },
});
