import type { AuthChangeEvent, AuthError, Session, User } from '@supabase/supabase-js';
import { toDisplayName } from '../validation/profile';
import type { CompleteSignUp, CompleteSignUpWithPassword } from '../validation/auth';
import { ApiError, fromAuthError, requireUserId, unwrap, type MomentSupabaseClient } from './errors';

// Supabase Auth flows from the Figma sign-in screens. Inputs are the outputs of
// the matching schemas in `validation/auth.ts` (phones are already E.164).

type AuthResult = { data: unknown; error: AuthError | null };
/** The success branch of a Supabase Auth response union. */
type AuthData<R extends AuthResult> = Extract<R, { error: null }>['data'];

async function call<R extends AuthResult>(promise: Promise<R>): Promise<AuthData<R>> {
  let result: R;
  try {
    result = await promise;
  } catch (cause) {
    throw new ApiError('network', 'Network request failed', undefined, undefined, cause);
  }
  if (result.error) throw fromAuthError(result.error);
  return result.data as AuthData<R>;
}

export type OAuthProvider = 'apple' | 'google' | 'facebook';

export type EmailSignInMethod = 'password' | 'code' | 'new';

export function createAuthApi(db: MomentSupabaseClient) {
  return {
    getSession: async (): Promise<Session | null> => (await call(db.auth.getSession())).session,

    /** Validates the JWT with Supabase (use on the server before trusting the user). */
    getUser: async (): Promise<User | null> => {
      const { data, error } = await db.auth.getUser();
      if (error) {
        if (error.name === 'AuthSessionMissingError') return null;
        throw fromAuthError(error);
      }
      return data.user;
    },

    onAuthStateChange: (callback: (event: AuthChangeEvent, session: Session | null) => void) => {
      const { data } = db.auth.onAuthStateChange(callback);
      return () => data.subscription.unsubscribe();
    },

    /**
     * "Sign in / Up with phone": texts an OTP. Creates the account on first use
     * unless `createUser` is false (phone password recovery).
     */
    sendPhoneOtp: (phone: string, { createUser = true }: { createUser?: boolean } = {}) =>
      call(db.auth.signInWithOtp({ phone, options: { channel: 'sms', shouldCreateUser: createUser } })),

    /** "Sign Up with email" / "Sign in with email": emails an OTP. */
    sendEmailOtp: (email: string, { createUser = true }: { createUser?: boolean } = {}) =>
      call(db.auth.signInWithOtp({ email, options: { shouldCreateUser: createUser } })),

    /** "Sign In OTP" after a phone number. */
    verifyPhoneOtp: ({ phone, code }: { phone: string; code: string }) =>
      call(db.auth.verifyOtp({ phone, token: code, type: 'sms' })),

    /** "Sign In OTP" after an email. */
    verifyEmailOtp: ({ email, code }: { email: string; code: string }) =>
      call(db.auth.verifyOtp({ email, token: code, type: 'email' })),

    /** "Enter Password". */
    signInWithPassword: ({ email, password }: { email: string; password: string }) =>
      call(db.auth.signInWithPassword({ email, password })),

    /**
     * Email sign up with a password (Finish signing up (email), 2009:3227).
     * `signedIn` is false when the project asks new users to confirm their
     * email first: no session yet, Supabase has sent a confirmation email.
     */
    signUpWithEmail: async ({ email, password }: { email: string; password: string }): Promise<{ signedIn: boolean }> => {
      const data = await call(db.auth.signUp({ email, password }));
      return { signedIn: Boolean(data.session) };
    },

    /** Business portal login with a phone number (E.164) and password. */
    signInWithPhonePassword: ({ phone, password }: { phone: string; password: string }) =>
      call(db.auth.signInWithPassword({ phone, password })),

    /** "Forgot Password": emails a reset link that opens `redirectTo`. */
    sendPasswordReset: (email: string, redirectTo: string) =>
      call(db.auth.resetPasswordForEmail(email, { redirectTo })),

    /** Sets a new password for the signed-in (or recovering) user. */
    updatePassword: (password: string) => call(db.auth.updateUser({ password })),

    /** Personal Information > Email > Edit. Supabase emails a confirmation link. */
    changeEmail: (email: string) => call(db.auth.updateUser({ email })),

    /** Personal Information > Phone > Edit. Confirm with `verifyPhoneChange`. */
    changePhone: (phone: string) => call(db.auth.updateUser({ phone })),

    verifyPhoneChange: ({ phone, code }: { phone: string; code: string }) =>
      call(db.auth.verifyOtp({ phone, token: code, type: 'phone_change' })),

    /** Confirms a new email with the code Supabase emailed (needs SMTP on hosted projects). */
    verifyEmailChange: ({ email, code }: { email: string; code: string }) =>
      call(db.auth.verifyOtp({ email, token: code, type: 'email_change' })),

    /**
     * Login & Security > Update password: checks the current password by signing
     * in again, then sets the new one and records when (user metadata).
     */
    changePassword: async ({ login, current, next }: { login: { email: string } | { phone: string }; current: string; next: string }) => {
      const check = await db.auth.signInWithPassword({ ...login, password: current });
      if (check.error) throw new ApiError('invalid', 'Your current password isn’t right.', undefined, undefined, check.error);
      return call(db.auth.updateUser({ password: next, data: { password_changed_at: new Date().toISOString() } }));
    },

    /** "Log out of other devices": ends every other session of this user. */
    signOutOthers: () => call(db.auth.signOut({ scope: 'others' }).then((r) => ({ data: null, error: r.error }))).then(() => undefined),

    /** Native Apple / Google sign-in: pass the ID token from the platform SDK. */
    signInWithIdToken: ({ provider, token, nonce }: { provider: 'apple' | 'google'; token: string; nonce?: string }) =>
      call(db.auth.signInWithIdToken({ provider, token, nonce })),

    /**
     * Browser OAuth (web, or mobile via an auth session). Returns the provider URL;
     * on mobile pass `skipBrowserRedirect: true` and open it with expo-web-browser.
     */
    signInWithOAuth: async (provider: OAuthProvider, redirectTo: string, skipBrowserRedirect = false) =>
      (await call(db.auth.signInWithOAuth({ provider, options: { redirectTo, skipBrowserRedirect } }))).url,

    /** Exchanges the `code` from an OAuth or magic link redirect for a session (PKCE). */
    exchangeCodeForSession: (code: string) => call(db.auth.exchangeCodeForSession(code)),

    signOut: () => call(db.auth.signOut().then((r) => ({ data: null, error: r.error }))).then(() => undefined),

    /**
     * Which step follows the email on "Login or sign up" (Figma 12:845):
     * 'password' -> Enter Password, 'code' -> email code (account without a
     * password), 'new' -> email code, then Create password and Finish signing up.
     */
    emailSignInMethod: async (email: string): Promise<EmailSignInMethod> => {
      const method = await unwrap(db.rpc('email_sign_in_method', { p_email: email }));
      return method === 'password' || method === 'code' ? method : 'new';
    },

    /**
     * True while a signed-in user has not finished sign up ("Finish signing up"),
     * so the app can send returning users straight past it. False when signed out.
     */
    needsSignUp: async (): Promise<boolean> => {
      const { data } = await db.auth.getSession();
      const userId = data.session?.user.id;
      if (!userId) return false;
      const row = await unwrap(
        db.from('profile_private').select('sign_up_completed_at').eq('user_id', userId).maybeSingle(),
      );
      return !row?.sign_up_completed_at;
    },

    /**
     * "Sign Up Finishing": name, email, date of birth, marketing choice, optional
     * password, and acceptance of the current Terms and Privacy Policy.
     */
    completeSignUp: async (form: CompleteSignUp | CompleteSignUpWithPassword) => {
      const userId = await requireUserId(db);
      const displayName = toDisplayName(form.firstName, form.lastName);
      const { data: current } = await db.auth.getUser();

      await call(
        db.auth.updateUser({
          ...('password' in form ? { password: form.password } : {}),
          // Phone sign-ups add an email here; Supabase sends a confirmation link.
          ...(current.user?.email?.toLowerCase() !== form.email ? { email: form.email } : {}),
          data: { display_name: displayName, first_name: form.firstName, last_name: form.lastName },
        }),
      );

      await unwrap(db.from('profiles').update({ display_name: displayName }).eq('id', userId));

      const prefs = await unwrap(
        db.from('profile_private').select('notification_prefs').eq('user_id', userId).maybeSingle(),
      );
      const existing = (prefs?.notification_prefs ?? {}) as Record<string, unknown>;
      await unwrap(
        db
          .from('profile_private')
          .update({
            first_name: form.firstName,
            last_name: form.lastName,
            date_of_birth: form.dateOfBirth,
            notification_prefs: { ...existing, marketing: !form.marketingOptOut },
            sign_up_completed_at: new Date().toISOString(),
          })
          .eq('user_id', userId),
      );

      const docs = await unwrap(
        db
          .from('legal_documents')
          .select('id, type, published_at')
          .in('type', ['terms', 'privacy'])
          .not('published_at', 'is', null)
          .order('published_at', { ascending: false }),
      );
      const latest = ['terms', 'privacy'].flatMap((type) => {
        const doc = docs.find((d) => d.type === type);
        return doc ? [{ user_id: userId, document_id: doc.id }] : [];
      });
      if (latest.length) {
        await unwrap(db.from('legal_acceptances').upsert(latest, { onConflict: 'user_id,document_id', ignoreDuplicates: true }));
      }
    },
  };
}
