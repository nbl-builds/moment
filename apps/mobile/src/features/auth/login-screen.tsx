import { emailSignInSchema, formatPkPhoneInput, phoneSignInSchema, v2Auth, v2Colors, v2Radii, v2Shadows, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, TextField, V2Text } from '@/components/v2';
import { AUTH_BYPASS } from '@/lib/auth-bypass';
import { PHONE_AUTH_ENABLED } from '@/lib/flags';
import { AuthLogo, LegalNote, OrDivider, SocialRow } from './auth-parts';
import { routeForEmail } from './email-flow';
import { LOGIN_HERO } from './layout';
import { comingSoon } from './login-sheet-provider';
import { sendCode } from './otp';

const ORBIT_OUTER = require('../../../assets/v2/auth/orbit-outer.png');
const ORBIT_INNER = require('../../../assets/v2/auth/orbit-inner.png');

/** Orbits, avatars and dots above the login form (2008:3025 .. 2008:3105). */
function LoginHero() {
  const h = LOGIN_HERO;
  return (
    <View style={styles.hero} accessible={false} importantForAccessibility="no-hide-descendants">
      <Image source={ORBIT_OUTER} style={[styles.abs, h.outer]} contentFit="contain" />
      <Image source={ORBIT_INNER} style={[styles.abs, h.inner]} contentFit="contain" />
      {h.dots.map((d) => (
        <View
          key={d.key}
          style={[styles.abs, { left: d.x, top: d.y, width: d.size, height: d.size, borderRadius: d.size / 2, backgroundColor: v2Colors[d.color] }]}
        />
      ))}
      {h.avatars.map((a) => (
        <View key={a.key} style={[styles.abs, styles.avatar, { left: a.x, top: a.y, width: a.size, height: a.size, borderRadius: a.size / 2 }]}>
          <Image source={a.source} style={styles.avatarImage} contentFit="cover" />
        </View>
      ))}
    </View>
  );
}

/**
 * v2 Login: email first (2008:3065). The phone variant (2008:2993) only shows
 * with the phone sign-in flag; social buttons say "Coming soon" until their providers are wired.
 */
export function LoginScreen({ mode }: { mode: 'email' | 'phone' }) {
  const insets = useSafeAreaInsets();
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isEmail = mode === 'email';

  const onContinue = async () => {
    if (busy) return;
    setError(null);
    let next: Parameters<typeof router.push>[0];
    setBusy(true);
    try {
      if (isEmail) {
        const parsed = emailSignInSchema.safeParse({ email: value });
        if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Enter a valid email address');
        next = await routeForEmail(parsed.data.email);
      } else {
        const parsed = phoneSignInSchema.safeParse({ phone: value });
        let phone: string;
        if (parsed.success) phone = parsed.data.phone;
        // The dev auth bypass takes any number.
        else if (AUTH_BYPASS) phone = `+92${value.replace(/\D/g, '')}`;
        else return setError(parsed.error.issues[0]?.message ?? 'Enter a valid phone number');
        await sendCode({ phone });
        next = { pathname: '/verify-code', params: { phone } };
      }
      router.push(next);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + v2Auth.logoTop, paddingBottom: insets.bottom + v2Space.screenX }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AuthLogo />
        <LoginHero />
        <View style={styles.form}>
          <V2Text variant="h1" color="dark" align="center" accessibilityRole="header">
            Login or sign up
          </V2Text>
          <V2Text variant="body14Medium" color="muted" align="center">
            Book trusted local services and plan with your people.
          </V2Text>
          {isEmail ? (
            <TextField
              label="Email"
              value={value}
              onChangeText={(t) => {
                setValue(t);
                if (error) setError(null);
              }}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="go"
              onSubmitEditing={() => void onContinue()}
              error={error}
            />
          ) : (
            <TextField
              label="Phone number"
              value={value}
              onChangeText={(t) => {
                setValue(formatPkPhoneInput(t));
                if (error) setError(null);
              }}
              placeholder="300 1234567"
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              onSubmitEditing={() => void onContinue()}
              error={error}
              leading={
                <View style={styles.chip} accessible accessibilityLabel="Pakistan, plus 92">
                  <V2Text variant="body14Bold" color="dark">
                    PK +92
                  </V2Text>
                </View>
              }
            />
          )}
          <Button label="Continue" shape="pill" fullWidth loading={busy} onPress={() => void onContinue()} />
          <OrDivider />
          <SocialRow
            providers={[
              { key: 'apple', icon: 'v2-apple', label: 'Apple', onPress: comingSoon },
              { key: 'google', icon: 'v2-google', label: 'Google', onPress: comingSoon },
              { key: 'facebook', icon: 'v2-facebook', label: 'Facebook', onPress: comingSoon },
            ]}
          />
          {isEmail ? (
            PHONE_AUTH_ENABLED ? (
              <Button label="Continue with phone" variant="outline" shape="pill" fullWidth onPress={() => router.replace('/sign-in-phone')} />
            ) : null
          ) : (
            <Button label="Continue with email" variant="outline" shape="pill" fullWidth onPress={() => router.replace('/sign-in-email')} />
          )}
          <LegalNote>By continuing you agree to Moment’s Terms of Service and Privacy Policy.</LegalNote>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.card },
  content: { paddingHorizontal: v2Space.screenX },
  hero: {
    alignSelf: 'center',
    width: v2Auth.heroWidth,
    height: v2Auth.heroHeight,
    marginTop: v2Auth.heroToContent,
  },
  abs: { position: 'absolute' },
  avatar: {
    borderWidth: v2Auth.avatarBorder,
    borderColor: v2Colors.card,
    backgroundColor: v2Colors.card,
    ...v2Shadows.avatar,
  },
  avatarImage: { flex: 1, borderRadius: v2Radii.round },
  form: { marginTop: v2Auth.heroToContent, gap: v2Auth.gap },
  chip: {
    backgroundColor: v2Colors.card,
    borderRadius: v2Radii.chip,
    paddingHorizontal: v2Space.chipX,
    paddingVertical: v2Space.chipY,
  },
});
