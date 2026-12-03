import { Redirect } from 'expo-router';
import { LoginScreen } from '@/features/auth/login-screen';
import { PHONE_AUTH_ENABLED } from '@/lib/flags';

/** Login phone (App Design 2 2008:2993). Behind the phone sign-in flag until an SMS provider is chosen. */
export default function SignInPhoneScreen() {
  if (!PHONE_AUTH_ENABLED) return <Redirect href="/sign-in-email" />;
  return <LoginScreen mode="phone" />;
}
