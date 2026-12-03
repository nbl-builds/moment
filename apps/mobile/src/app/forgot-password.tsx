import { emailSchema, forgotPasswordSchema, v2Auth } from '@moment/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, TextField, V2Text } from '@/components/v2';
import { AuthScreen, HeroBadge, InlineLink } from '@/features/auth/auth-parts';
import { sendPasswordResetEmail } from '@/features/auth/email-flow';
import { useCountdown } from '@/hooks/use-countdown';

const RESEND_COOLDOWN_S = 60;

/**
 * Forgot password (App Design 2 2009:3399), then Reset link sent (2009:3438).
 * Also opened for an account made by phone that has no password yet
 * (`reason=no-password`): the link sets its first password.
 */
export default function ForgotPasswordScreen() {
  const { email: initialEmail = '', reason } = useLocalSearchParams<{ email?: string; reason?: string }>();
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const cooldown = useCountdown(RESEND_COOLDOWN_S, { startOnMount: false });
  const noPassword = reason === 'no-password';

  const send = async (address: string) => {
    await sendPasswordResetEmail(address);
    setSentTo(address);
    cooldown.restart();
  };

  const onSend = async () => {
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Enter a valid email address');
    setSending(true);
    setError(null);
    try {
      await send(parsed.data.email);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const onResend = () => {
    if (sentTo && cooldown.remaining === 0) void send(sentTo).catch(() => undefined);
  };

  if (sentTo) {
    return (
      <AuthScreen
        onBack={() => setSentTo(null)}
        footer={
          <View style={styles.sentFooter}>
            <Button label="Back to login" shape="pill" fullWidth onPress={() => router.dismissTo('/sign-in-email')} />
            <InlineLink
              text="Didn’t get it?"
              link={cooldown.remaining > 0 ? `Send again in 0:${String(cooldown.remaining).padStart(2, '0')}` : 'Send again'}
              disabled={cooldown.remaining > 0}
              onPress={onResend}
            />
          </View>
        }
      >
        <View style={styles.sent}>
          <HeroBadge icon="v2-mail" />
          <View style={styles.sentText}>
            <V2Text variant="h1" color="dark" align="center" accessibilityRole="header">
              Check your inbox
            </V2Text>
            <V2Text variant="body14Medium" color="muted" align="center">
              We sent a reset link to {sentTo}. It works for 1 hour.
            </V2Text>
          </View>
        </View>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen
      title={noPassword ? 'Set a password' : 'Reset your password'}
      subtitle={
        noPassword
          ? 'This account has no password yet. We’ll email you a link to set one.'
          : 'Enter the email on your account and we’ll send you a reset link.'
      }
      footer={
        <Button label="Send link" shape="pill" fullWidth loading={sending} disabled={!emailSchema.safeParse(email).success} onPress={() => void onSend()} />
      }
    >
      <TextField
        label="Email"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          if (error) setError(null);
        }}
        placeholder="you@example.com"
        autoFocus={!initialEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="send"
        onSubmitEditing={() => void onSend()}
        error={error}
      />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  // Badge top at y240: 144 below the back button's bottom edge (96), less the title gap the column adds.
  sent: { marginTop: v2Auth.badgeTop - v2Auth.titleTop, gap: v2Auth.badgeToTitle },
  sentText: { gap: v2Auth.heroTextGap },
  sentFooter: { gap: v2Auth.resendGap },
});
