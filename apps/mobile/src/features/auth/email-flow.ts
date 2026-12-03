import type { EmailSignInMethod } from '@moment/shared';
import type { Href } from 'expo-router';
import * as Linking from 'expo-linking';
import { api } from '@/lib/api';
import { AUTH_BYPASS } from '@/lib/auth-bypass';
import { PHONE_AUTH_ENABLED } from '@/lib/flags';
import { sendCode, signInAsDevUser } from './otp';

// Email first sign-in (v2, App Design 2 "Sign in and sign up"):
//   /sign-in-email -> 'password' -> /enter-password -> Home
//                  -> 'new'      -> /finish-sign-up?email= (names, birthday, password) -> sign up -> Face ID -> Home
//                  -> 'code'     -> account without a password (made by phone):
//                                   with the phone flag, the email code; without it, /forgot-password to set one
//   /enter-password -> "Forgot password?" -> /forgot-password -> reset link sent -> email link -> /reset-password
//
// No step sends a code by email, so sign up works where Supabase has no SMTP
// (staging confirms new emails automatically).
//
// With the dev auth bypass on, nothing is sent and every sign-in becomes the
// dev user; emails starting with "new" take the new-user path.

/** Which step follows the email. */
export async function emailSignInMethod(email: string): Promise<EmailSignInMethod> {
  if (AUTH_BYPASS) return email.startsWith('new') ? 'new' : 'password';
  return api.auth.emailSignInMethod(email);
}

/**
 * The screen after "Continue" with an email (Login email 2008:3065, Login to
 * book 2009:3958). Throws if the email check (or the code send) fails.
 */
export async function routeForEmail(email: string): Promise<Href> {
  const method = await emailSignInMethod(email);
  if (method === 'password') return { pathname: '/enter-password', params: { email } };
  if (method === 'new') return { pathname: '/finish-sign-up', params: { email, signup: 'email' } };
  // An account made by phone that has no password yet.
  if (PHONE_AUTH_ENABLED) {
    await sendCode({ email });
    return { pathname: '/verify-code', params: { email } };
  }
  return { pathname: '/forgot-password', params: { email, reason: 'no-password' } };
}

/** Enter Password. Throws ApiError('invalid') for a wrong password. */
export async function signInWithPassword(email: string, password: string): Promise<void> {
  if (AUTH_BYPASS) return signInAsDevUser();
  await api.auth.signInWithPassword({ email, password });
}

/**
 * Creates the account from Finish signing up (email). False when the project
 * wants the email confirmed first (no session yet).
 */
export async function signUpWithEmail(email: string, password: string): Promise<boolean> {
  if (AUTH_BYPASS) {
    await signInAsDevUser();
    return true;
  }
  return (await api.auth.signUpWithEmail({ email, password })).signedIn;
}

/** Create password / Set new password, for the signed-in user. */
export async function setPassword(password: string): Promise<void> {
  // The bypass signs in as the shared dev user: leave its password alone.
  if (AUTH_BYPASS) return;
  await api.auth.updatePassword(password);
}

/**
 * Where the reset email's link opens the app: moment://reset-password in a
 * build, exp://<host>/--/reset-password in Expo Go. Both are allowed in
 * supabase/config.toml (additional_redirect_urls).
 */
export const resetPasswordRedirect = (): string => Linking.createURL('reset-password');

/** Forgot Password: sends the reset email (nothing with the bypass on). */
export async function sendPasswordResetEmail(email: string): Promise<void> {
  if (AUTH_BYPASS) return;
  await api.auth.sendPasswordReset(email, resetPasswordRedirect());
}
