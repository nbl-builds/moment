import { emailSignInSchema } from '@moment/shared';
import { router, usePathname, type Href } from 'expo-router';
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { showToast } from '@/components/toast';
import { PHONE_AUTH_ENABLED } from '@/lib/flags';
import { routeForEmail } from './email-flow';
import { isGuestMode, setGuestMode } from './guest-mode';
import { LoginToBookSheet, type LoginReason } from './login-to-book-sheet';
import { resetTo, returnAfterSignIn } from './sign-in-flow';
import { useSession } from './use-session';

interface OpenOptions {
  /** Pre-fill the email field. */
  email?: string;
  /** A guest tried to book, save, join or message: sets the title, and they come back here after signing in. */
  reason?: LoginReason;
  /** Where to land after signing in, when not the current screen (e.g. Confirm Reservation). */
  returnTo?: Href;
}

interface LoginSheetContextValue {
  openLoginSheet: (options?: OpenOptions) => void;
  closeLoginSheet: () => void;
}

const LoginSheetContext = createContext<LoginSheetContextValue | null>(null);

/** Screens that are not worth coming back to after signing in. */
const NO_RETURN = new Set(['/', '/onboarding', '/get-started', '/home', '/sign-in-email', '/sign-in-phone', '/verify-code']);

/**
 * Hosts the single v2 "Login to book" sheet (2009:3958) above every screen.
 * Mount once near the root; open it from anywhere with `useLoginSheet().openLoginSheet()`.
 */
export function LoginSheetProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const session = useSession();
  const [visible, setVisible] = useState(false);
  const [reason, setReason] = useState<LoginReason | undefined>();
  const [initialEmail, setInitialEmail] = useState('');
  // Remounts the content on every open so it starts from `initialEmail`.
  const [openCount, setOpenCount] = useState(0);
  /** True once the guest chose a way to sign in: closing then keeps the return target. */
  const continuing = useRef(false);

  const openLoginSheet = useCallback(
    (options?: OpenOptions) => {
      setInitialEmail(options?.email ?? '');
      setReason(options?.reason);
      continuing.current = false;
      // After signing in, come back to what they were doing.
      const back = options?.returnTo ?? (NO_RETURN.has(pathname) ? null : (pathname as Href));
      if (back) returnAfterSignIn(back);
      setOpenCount((n) => n + 1);
      setVisible(true);
    },
    [pathname],
  );
  const closeLoginSheet = useCallback(() => setVisible(false), []);
  const value = useMemo(() => ({ openLoginSheet, closeLoginSheet }), [openLoginSheet, closeLoginSheet]);

  // Email first: the same routing as the Login screen (Enter password, Finish signing up, ...).
  const continueWithEmail = useCallback(async (email: string) => {
    const parsed = emailSignInSchema.safeParse({ email });
    if (!parsed.success) throw new Error(parsed.error.issues[0]?.message ?? 'Enter a valid email address');
    const next = await routeForEmail(parsed.data.email);
    continuing.current = true;
    setVisible(false);
    router.push(next);
  }, []);

  const continueWithPhone = useCallback(() => {
    continuing.current = true;
    setVisible(false);
    router.push('/sign-in-phone');
  }, []);

  /** Swipe, overlay tap or Android back: close and stay where they were. */
  const close = useCallback(() => {
    setVisible(false);
    if (!continuing.current) returnAfterSignIn(null);
  }, []);

  /**
   * "Skip for now": the same, except before the app has started (onboarding:
   * no session and not yet a guest), where it starts browsing as a guest on Home.
   */
  const skip = useCallback(() => {
    close();
    if (session) return;
    void isGuestMode().then((guest) => {
      if (guest) return;
      void setGuestMode(true);
      resetTo('/home');
    });
  }, [session, close]);

  return (
    <LoginSheetContext.Provider value={value}>
      {children}
      {/* Apple and Google are wired with the other providers before launch. */}
      <LoginToBookSheet
        key={openCount}
        visible={visible}
        reason={reason}
        initialEmail={initialEmail}
        onContinueWithEmail={continueWithEmail}
        onPhone={PHONE_AUTH_ENABLED ? continueWithPhone : undefined}
        onApple={comingSoon}
        onGoogle={comingSoon}
        onFacebook={comingSoon}
        onClose={close}
        onSkip={skip}
      />
    </LoginSheetContext.Provider>
  );
}

/** Social providers are wired at the end, with the SMS provider. */
export const comingSoon = () => showToast('Coming soon');

export function useLoginSheet(): LoginSheetContextValue {
  const ctx = useContext(LoginSheetContext);
  if (!ctx) throw new Error('useLoginSheet must be used inside <LoginSheetProvider>');
  return ctx;
}
