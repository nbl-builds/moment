import { formatPkPhoneInput, phoneSignInSchema } from '@moment/shared';
import { router, usePathname, type Href } from 'expo-router';
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { showToast } from '@/components/toast';
import { AUTH_BYPASS } from '@/lib/auth-bypass';
import { isGuestMode, setGuestMode } from './guest-mode';
import { LoginToBookSheet, type LoginReason } from './login-to-book-sheet';
import { sendCode } from './otp';
import { resetTo, returnAfterSignIn } from './sign-in-flow';
import { useSession } from './use-session';

interface OpenOptions {
  /** Pre-fill the phone field, e.g. "Edit" on the code screen. E.164 or national. */
  phone?: string;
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
const NO_RETURN = new Set(['/', '/onboarding', '/get-started', '/home', '/sign-in-email', '/verify-code']);

/**
 * Hosts the single v2 "Login to book" sheet (2009:3958) above every screen.
 * Mount once near the root; open it from anywhere with `useLoginSheet().openLoginSheet()`.
 */
export function LoginSheetProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const session = useSession();
  const [visible, setVisible] = useState(false);
  const [reason, setReason] = useState<LoginReason | undefined>();
  const [initialPhone, setInitialPhone] = useState('');
  // Remounts the content on every open so it starts from `initialPhone`.
  const [openCount, setOpenCount] = useState(0);
  /** True once the guest chose a way to sign in: closing then keeps the return target. */
  const continuing = useRef(false);

  const openLoginSheet = useCallback(
    (options?: OpenOptions) => {
      // "+923084282001" -> "308 4282001", the format the phone field shows.
      setInitialPhone(options?.phone ? formatPkPhoneInput(options.phone) : '');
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

  const continueWithPhone = useCallback(async (nationalNumber: string) => {
    const parsed = phoneSignInSchema.safeParse({ phone: nationalNumber });
    let phone: string;
    if (parsed.success) phone = parsed.data.phone;
    // The dev auth bypass takes any number; it is only shown on the code screen.
    else if (AUTH_BYPASS) phone = `+92${nationalNumber.replace(/\D/g, '')}`;
    else throw new Error(parsed.error.issues[0]?.message ?? 'Enter a valid phone number');
    await sendCode({ phone });
    continuing.current = true;
    setVisible(false);
    router.push({ pathname: '/verify-code', params: { phone } });
  }, []);

  const continueWithEmail = useCallback(() => {
    continuing.current = true;
    setVisible(false);
    router.push('/sign-in-email');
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
        initialPhone={initialPhone}
        onContinueWithPhone={continueWithPhone}
        onEmail={continueWithEmail}
        onApple={comingSoon}
        onGoogle={comingSoon}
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
