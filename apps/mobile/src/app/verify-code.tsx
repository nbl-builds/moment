import { ApiError, formatPkPhone, OTP_LENGTH, v2Auth } from '@moment/shared';
import { useQueryClient } from '@tanstack/react-query';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, OtpBoxes, V2Text } from '@/components/v2';
import { AuthScreen, InlineLink } from '@/features/auth/auth-parts';
import { sendCode, verifyCode, type OtpTarget } from '@/features/auth/otp';
import { resetTo, routeAfterSignIn } from '@/features/auth/sign-in-flow';
import { useCountdown } from '@/hooks/use-countdown';
import { api } from '@/lib/api';
import { PHONE_AUTH_ENABLED } from '@/lib/flags';

const RESEND_COOLDOWN_S = 60;
const WRONG_CODE = 'That code doesn’t match. Check it and try again.';

const messageOf = (e: unknown) => (e instanceof Error && e.message ? e.message : 'Something went wrong. Please try again.');

/**
 * Enter the code (App Design 2: phone 2008:3135, filled 2008:3185, wrong
 * 2008:3238, email 2008:3293). Signing in with a code is behind the phone
 * sign-in flag. `mode=phone-change` confirms a new number for the signed-in
 * user (Confirm Reservation > Phone number > Add), then goes back.
 */
export default function VerifyCodeScreen() {
  const { phone, email, mode } = useLocalSearchParams<{ phone?: string; email?: string; mode?: string }>();
  const phoneChange = mode === 'phone-change' && Boolean(phone);
  const queryClient = useQueryClient();
  const target: OtpTarget = email ? { email } : { phone: phone ?? '' };
  const sentTo = email ?? (phone ? formatPkPhone(phone) : '');

  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);
  const cooldown = useCountdown(RESEND_COOLDOWN_S);
  const complete = code.length === OTP_LENGTH;

  if (!PHONE_AUTH_ENABLED && !phoneChange) return <Redirect href="/sign-in-email" />;

  const onContinue = async (value = code) => {
    if (value.length !== OTP_LENGTH || verifying) return;
    setVerifying(true);
    try {
      if (phoneChange) {
        await api.auth.verifyPhoneChange({ phone: phone ?? '', code: value });
        await queryClient.invalidateQueries({ queryKey: ['me'] });
        router.back();
        return;
      }
      await verifyCode(target, value);
      resetTo(await routeAfterSignIn());
    } catch (e) {
      setError(e instanceof ApiError && e.code === 'invalid' ? WRONG_CODE : messageOf(e));
    } finally {
      setVerifying(false);
    }
  };

  const onResend = async () => {
    if (cooldown.remaining > 0) return;
    cooldown.restart();
    setCode('');
    setError(null);
    try {
      if (phoneChange) await api.auth.changePhone(phone ?? '');
      else await sendCode(target);
    } catch (e) {
      setError(messageOf(e));
    }
  };

  const seconds = cooldown.remaining;
  return (
    <AuthScreen
      title="Enter the code"
      gap={v2Auth.codeGap}
      subtitle={
        <View style={styles.sentRow}>
          <V2Text variant="body14Medium" color="muted">
            Sent to {sentTo}
          </V2Text>
          {/* Back to the login screen with the address still typed. */}
          <Pressable onPress={() => router.back()} hitSlop={8} accessibilityRole="button" accessibilityLabel={email ? 'Edit email' : 'Edit phone number'}>
            <V2Text variant="body14Bold" color="dark">
              Edit
            </V2Text>
          </Pressable>
        </View>
      }
      footer={<Button label="Continue" shape="pill" fullWidth loading={verifying} disabled={!complete} onPress={() => void onContinue()} />}
    >
      <OtpBoxes
        value={code}
        onChangeText={(next) => {
          setCode(next);
          if (error) setError(null);
        }}
        onFilled={(full) => void onContinue(full)}
        error={error}
      />
      <InlineLink
        text="Didn’t get it?"
        link={seconds > 0 ? `Send again in ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : 'Send again'}
        disabled={seconds > 0}
        align="left"
        onPress={() => void onResend()}
      />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  sentRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: v2Auth.inlineGap },
});
