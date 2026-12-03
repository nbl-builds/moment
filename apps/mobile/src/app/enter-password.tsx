import { ApiError, passwordSignInSchema, v2Auth, v2Colors, v2Radii, v2Space } from '@moment/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, TextField, V2Text } from '@/components/v2';
import { AuthScreen } from '@/features/auth/auth-parts';
import { signInWithPassword } from '@/features/auth/email-flow';
import { resetTo, routeAfterSignIn } from '@/features/auth/sign-in-flow';

/** Enter password (App Design 2 2009:3347), for an email that already has a password. */
export default function EnterPasswordScreen() {
  const { email = '' } = useLocalSearchParams<{ email: string }>();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    const parsed = passwordSignInSchema.safeParse({ email, password });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Enter your password');
    setBusy(true);
    setError(null);
    try {
      await signInWithPassword(parsed.data.email, parsed.data.password);
      resetTo(await routeAfterSignIn());
    } catch (e) {
      if (e instanceof ApiError && e.code === 'invalid') setError('Incorrect password. Try again or reset it.');
      else setError(e instanceof Error && e.message ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthScreen
      title="Welcome back"
      subtitle="Enter the password for your account."
      footer={<Button label="Sign in" shape="pill" fullWidth loading={busy} onPress={() => void submit()} />}
    >
      {/* Account chip (2009:3379): initial, email and Change. */}
      <View style={styles.chip}>
        <View style={styles.initial}>
          <V2Text variant="body12Bold" color="lime">
            {email.charAt(0).toUpperCase()}
          </V2Text>
        </View>
        <V2Text variant="body14Bold" color="dark" numberOfLines={1} style={styles.chipEmail}>
          {email}
        </V2Text>
        <Pressable onPress={() => router.replace('/sign-in-email')} hitSlop={10} accessibilityRole="button" accessibilityLabel="Change email">
          <V2Text variant="body12Bold" color="muted">
            Change
          </V2Text>
        </Pressable>
      </View>
      <TextField
        label="Password"
        password
        value={password}
        onChangeText={(t) => {
          setPassword(t);
          if (error) setError(null);
        }}
        autoFocus
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={() => void submit()}
        error={error}
      />
      <Pressable
        onPress={() => router.push({ pathname: '/forgot-password', params: { email } })}
        hitSlop={8}
        accessibilityRole="button"
        style={styles.forgot}
      >
        <V2Text variant="body14Bold" color="dark">
          Forgot password?
        </V2Text>
      </Pressable>
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    maxWidth: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.fieldIconGap,
    paddingHorizontal: v2Auth.chipX,
    paddingVertical: v2Auth.chipY,
    borderRadius: v2Auth.chipRadius,
    backgroundColor: v2Colors.bg,
  },
  initial: {
    width: v2Auth.chipAvatar,
    height: v2Auth.chipAvatar,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipEmail: { flexShrink: 1 },
  forgot: { alignSelf: 'flex-start' },
});
