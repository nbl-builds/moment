import { passwordSchema, passwordStrength, v2Auth, v2Colors } from '@moment/shared';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { showToast } from '@/components/toast';
import { Button, TextField, V2Text } from '@/components/v2';
import { AuthScreen, HeroBadge } from '@/features/auth/auth-parts';
import { setPassword } from '@/features/auth/email-flow';
import { resetTo, routeAfterSignIn } from '@/features/auth/sign-in-flow';
import { api } from '@/lib/api';

type LinkState = 'checking' | 'ready' | 'invalid';

/**
 * Set a new password, opened by the link in the reset email
 * (moment://reset-password?code=...). No v2 frame: built from Forgot password
 * (2009:3399) and the password field of Finish signing up (2009:3227).
 */
export default function ResetPasswordScreen() {
  const params = useLocalSearchParams<{ code?: string }>();
  const [state, setState] = useState<LinkState>('checking');
  const [password, setPasswordValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const exchanged = useRef(false);

  useEffect(() => {
    // The code works once; don't spend it twice if the effect re-runs.
    if (exchanged.current) return;
    exchanged.current = true;
    (async () => {
      if (!params.code) return setState('invalid');
      try {
        await api.auth.exchangeCodeForSession(params.code);
        setState('ready');
      } catch {
        setState('invalid');
      }
    })();
  }, [params.code]);

  const submit = async () => {
    if (busy) return;
    const parsed = passwordSchema.safeParse(password);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Enter a new password');
    setBusy(true);
    setError(null);
    try {
      await setPassword(parsed.data);
      showToast('Password updated');
      resetTo(await routeAfterSignIn());
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  if (state === 'checking') {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={v2Colors.dark} />
      </View>
    );
  }

  if (state === 'invalid') {
    return (
      <AuthScreen
        onBack={() => resetTo('/sign-in-email')}
        footer={<Button label="Back to login" shape="pill" fullWidth onPress={() => resetTo('/sign-in-email')} />}
      >
        <View style={styles.expired}>
          <HeroBadge icon="v2-mail" />
          <View style={styles.expiredText}>
            <V2Text variant="h1" color="dark" align="center" accessibilityRole="header">
              This link has expired
            </V2Text>
            <V2Text variant="body14Medium" color="muted" align="center">
              Reset links work once and expire after an hour. Ask for a new one from the login screen.
            </V2Text>
          </View>
        </View>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      title="Set a new password"
      subtitle="Choose a password you don’t use anywhere else."
      onBack={() => resetTo('/sign-in-email')}
      footer={<Button label="Save password" shape="pill" fullWidth loading={busy} onPress={() => void submit()} />}
    >
      <TextField
        label="New password"
        password
        value={password}
        onChangeText={(t) => {
          setPasswordValue(t);
          if (error) setError(null);
        }}
        placeholder="At least 8 characters"
        autoFocus
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={() => void submit()}
        strength={passwordStrength(password)}
        error={error}
        helperText="Use letters and numbers."
      />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: v2Colors.card },
  expired: { marginTop: v2Auth.badgeTop - v2Auth.titleTop, gap: v2Auth.badgeToTitle },
  expiredText: { gap: v2Auth.heroTextGap },
});
