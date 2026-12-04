import { useFocusEffect } from 'expo-router';
import { setStatusBarStyle } from 'expo-status-bar';
import { useCallback, useEffect, useSyncExternalStore } from 'react';

/**
 * Status bar colour. v2 screens are grey or white, so icons are dark by
 * default; routes whose top is a photo or dark are light (below). A screen
 * whose top changes as you scroll or between states (the business page's
 * pinned tabs, Booking confirmed, quiz moments) overrides it while focused
 * with `useStatusBarOverride`.
 *
 * The style is global (`setStatusBarStyle`). View-controller-based status bars
 * are off in Expo (UIViewControllerBasedStatusBarAppearance NO), so native-stack
 * `statusBarStyle` options throw: don't use them.
 */
export type BarStyle = 'light' | 'dark';

/** Routes that open on a full-bleed photo or a dark background. */
const LIGHT_ROUTES: RegExp[] = [
  /^\/business\/[^/]+$/, // photo hero (dark once the tabs pin: override)
  /^\/trip\/[^/]+$/, // tour photo hero
  /^\/group\/(?!discover$|new$)[^/]+$/, // For you: group cover photo
  /^\/group\/[^/]+\/plans\/[^/]+$/, // Plan detail: plan cover photo
  /^\/group\/join\/[^/]+$/, // Join from invite: group cover
  /^\/bucket-list\/[^/]+$/, // List detail: cover collage
];

let override: BarStyle | null = null;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
function setOverride(next: BarStyle | null) {
  if (override === next) return;
  override = next;
  listeners.forEach((l) => l());
}

export const routeBarStyle = (pathname: string): BarStyle => (LIGHT_ROUTES.some((r) => r.test(pathname)) ? 'light' : 'dark');

/** Root layout: applies the focused screen's override, else the route's style. */
export function useAppStatusBar(pathname: string, splash: boolean) {
  const current = useSyncExternalStore(subscribe, () => override);
  const style: BarStyle = splash ? 'light' : (current ?? routeBarStyle(pathname));
  useEffect(() => {
    setStatusBarStyle(style, true);
  }, [style]);
}

/** While this screen is focused, use `style` (null: back to the route's style). */
export function useStatusBarOverride(style: BarStyle | null) {
  useFocusEffect(
    useCallback(() => {
      setOverride(style);
      return () => setOverride(null);
    }, [style]),
  );
}

/** JSX form of `useStatusBarOverride`, for screens with several returns. */
export function ScreenStatusBar({ style }: { style: BarStyle }) {
  useStatusBarOverride(style);
  return null;
}
