import { zodResolver } from '@hookform/resolvers/zod';
import {
  ApiError,
  completeSignUpSchema,
  completeSignUpWithPasswordSchema,
  MIN_SIGNUP_AGE,
  passwordStrength,
  v2Space,
  type CompleteSignUp,
  type CompleteSignUpWithPassword,
} from '@moment/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Controller, useForm, useWatch, type Resolver } from 'react-hook-form';
import { Alert, Keyboard, Pressable, StyleSheet, View } from 'react-native';
import type { z } from 'zod';
import { DatePickerSheet } from '@/components/date-picker-sheet';
import { Icon } from '@/components/ui/icon';
import { Button, Checkbox, TextField, V2Text } from '@/components/v2';
import { AuthScreen, LegalNote } from '@/features/auth/auth-parts';
import { signUpWithEmail } from '@/features/auth/email-flow';
import { resetTo, routeAfterProfile } from '@/features/auth/sign-in-flow';
import { api } from '@/lib/api';

type FormInput = z.input<typeof completeSignUpWithPasswordSchema>;
type FormOutput = CompleteSignUp | CompleteSignUpWithPassword;

const today = new Date();
const DOB_DEFAULT = new Date(today.getFullYear() - 25, 0, 1);
const DOB_MAX = new Date(today.getFullYear() - MIN_SIGNUP_AGE, today.getMonth(), today.getDate());
const DOB_MIN = new Date(1900, 0, 1);

/** "1996-03-23" -> "23 / 03 / 1996" (placeholder "DD / MM / YYYY"). */
function formatDob(value: string): string {
  const [y, m, d] = value.split('-');
  return y && m && d ? `${d} / ${m} / ${y}` : '';
}

/**
 * Finish signing up. Two v2 frames:
 * - email sign up (2009:3227, `signup=email`): no account yet; adds Password
 *   with the strength meter, and "Agree and continue" creates the account.
 * - signed in some other way (2009:3162, e.g. phone): no password.
 */
export default function FinishSignUpScreen() {
  const { email: signUpEmail, signup } = useLocalSearchParams<{ email?: string; signup?: string }>();
  const withPassword = signup === 'email';
  const [pickingDob, setPickingDob] = useState(false);

  const {
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormInput, unknown, FormOutput>({
    // Both schemas share every field but the password; the cast lets one form serve both frames.
    resolver: (withPassword ? zodResolver(completeSignUpWithPasswordSchema) : zodResolver(completeSignUpSchema)) as Resolver<FormInput, unknown, FormOutput>,
    defaultValues: {
      firstName: '',
      lastName: '',
      email: signUpEmail ?? '',
      dateOfBirth: '',
      password: '',
      // "Send me deals" starts unticked (2009:3301).
      marketingOptOut: true,
      acceptTerms: true,
    },
    mode: 'onTouched',
  });

  const dateOfBirth = useWatch({ control, name: 'dateOfBirth' });
  const password = useWatch({ control, name: 'password' }) ?? '';

  // Signed in without an email param (e.g. relaunching mid sign up): prefill the account's email.
  useEffect(() => {
    if (signUpEmail) return;
    api.auth
      .getUser()
      .then((user) => {
        if (user?.email) setValue('email', user.email);
      })
      .catch(() => undefined);
  }, [signUpEmail, setValue]);

  const onSubmit = handleSubmit(async (form) => {
    try {
      if ('password' in form) {
        const signedIn = await signUpWithEmail(form.email, form.password);
        if (!signedIn) {
          // The project asks new users to confirm their email first.
          Alert.alert('Confirm your email', `We sent a link to ${form.email}. Open it, then log in.`);
          resetTo('/sign-in-email');
          return;
        }
        // The password is set by sign up; the rest of the form saves to the profile.
        const { password: _password, ...profile } = form;
        await api.auth.completeSignUp(profile);
      } else {
        await api.auth.completeSignUp(form);
      }
      resetTo(await routeAfterProfile());
    } catch (e) {
      if (e instanceof ApiError && (e.code === 'conflict' || /already registered/i.test(e.message))) {
        setError('email', { message: 'This email already has an account. Log in instead.' });
      } else if (e instanceof ApiError && /password/i.test(e.message)) {
        setError('password', { message: e.message });
      } else if (e instanceof ApiError && /email/i.test(e.message)) {
        setError('email', { message: e.message });
      } else {
        Alert.alert('Could not finish signing up', e instanceof Error ? e.message : 'Please try again.');
      }
    }
  });

  // Email sign up has no account yet: back is just back. Otherwise leaving signs out,
  // so the next launch starts from onboarding.
  const onBack = async () => {
    if (withPassword) return router.back();
    await api.auth.signOut().catch(() => undefined);
    resetTo('/onboarding');
  };

  return (
    <>
      <AuthScreen
        title="Finish signing up"
        subtitle="A few details so pros know who’s coming."
        onBack={() => void onBack()}
        footer={<Button label="Agree and continue" shape="pill" fullWidth loading={isSubmitting} onPress={() => void onSubmit()} />}
      >
        <View style={styles.nameRow}>
          <Controller
            control={control}
            name="firstName"
            render={({ field }) => (
              <TextField
                style={styles.half}
                label="First name"
                placeholder="First name"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={errors.firstName?.message}
                autoCapitalize="words"
                autoComplete="given-name"
                textContentType="givenName"
                returnKeyType="next"
              />
            )}
          />
          <Controller
            control={control}
            name="lastName"
            render={({ field }) => (
              <TextField
                style={styles.half}
                label="Last name"
                placeholder="Last name"
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={errors.lastName?.message}
                autoCapitalize="words"
                autoComplete="family-name"
                textContentType="familyName"
                returnKeyType="next"
              />
            )}
          />
        </View>

        <Controller
          control={control}
          name="dateOfBirth"
          render={({ field }) => (
            <Pressable
              onPress={() => {
                Keyboard.dismiss();
                setPickingDob(true);
              }}
              accessibilityRole="button"
              accessibilityLabel={field.value ? `Date of birth, ${formatDob(field.value)}` : 'Date of birth'}
              accessibilityHint={errors.dateOfBirth?.message}
            >
              <View pointerEvents="none">
                <TextField
                  label="Date of birth"
                  placeholder="DD / MM / YYYY"
                  value={formatDob(field.value)}
                  editable={false}
                  error={errors.dateOfBirth?.message}
                  trailing={<Icon name="v2-calendar" size={20} v2Color="muted" />}
                />
              </View>
            </Pressable>
          )}
        />
        <V2Text variant="body12Medium" color="muted">
          You need to be 18 or older to book. We never share your birthday.
        </V2Text>

        <Controller
          control={control}
          name="email"
          render={({ field }) => (
            <TextField
              label="Email"
              placeholder="you@example.com"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.email?.message}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
            />
          )}
        />

        {withPassword ? (
          <Controller
            control={control}
            name="password"
            render={({ field }) => (
              <TextField
                label="Password"
                password
                placeholder="At least 8 characters"
                value={field.value ?? ''}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={errors.password?.message}
                strength={passwordStrength(password)}
                autoComplete="new-password"
                textContentType="newPassword"
              />
            )}
          />
        ) : null}

        <Controller
          control={control}
          name="marketingOptOut"
          render={({ field }) => (
            <Checkbox
              checked={!field.value}
              onChange={(deals) => field.onChange(!deals)}
              label="Send me deals and trip ideas. You can turn this off any time."
              accessibilityLabel="Send me deals and trip ideas"
            />
          )}
        />
        <LegalNote align="left">
          By tapping Agree and continue, you agree to Moment’s Terms of Service, Payments Terms and Privacy Policy.
        </LegalNote>
      </AuthScreen>

      <DatePickerSheet
        visible={pickingDob}
        value={dateOfBirth}
        initial={DOB_DEFAULT}
        minimumDate={DOB_MIN}
        maximumDate={DOB_MAX}
        title="Date of birth"
        onConfirm={(date) => setValue('dateOfBirth', date, { shouldValidate: true, shouldTouch: true })}
        onClose={() => setPickingDob(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  nameRow: { flexDirection: 'row', gap: v2Space.rowGap },
  half: { flex: 1 },
});
