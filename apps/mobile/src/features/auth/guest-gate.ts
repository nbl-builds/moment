import type { Href } from 'expo-router';
import { useCallback, useEffect, useRef } from 'react';
import { useLoginSheet } from './login-sheet-provider';
import type { LoginReason } from './login-to-book-sheet';
import { useSession } from './use-session';

/**
 * Guests browse every tab; booking, saving, joining a group and messaging need
 * an account. `requireAccount('book', go)` runs `go` when signed in, otherwise
 * opens the "Log in to book" sheet; after signing in they come back to this
 * screen (or `returnTo`).
 */
export function useGuestGate() {
  const session = useSession();
  const { openLoginSheet } = useLoginSheet();
  const requireAccount = useCallback(
    (reason: LoginReason, action: () => void, returnTo?: Href) => {
      if (session) action();
      else openLoginSheet({ reason, returnTo });
    },
    [session, openLoginSheet],
  );
  return { signedIn: Boolean(session), requireAccount };
}

/** Screens a guest can only reach by a link (a chat, a group): open the login sheet once on arrival. */
export function useLoginSheetForGuests(reason: LoginReason) {
  const session = useSession();
  const { openLoginSheet } = useLoginSheet();
  const shown = useRef(false);
  useEffect(() => {
    if (session !== null || shown.current) return;
    shown.current = true;
    openLoginSheet({ reason });
  }, [session, openLoginSheet, reason]);
}
