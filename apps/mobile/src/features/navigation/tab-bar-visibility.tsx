import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

// The v2 bottom bar sits below the tab screens, not over them. Older tab
// screens still draw their own bottom sheets inside the screen, so the bar
// steps aside while one is open (until those screens move to the v2 sheet).

interface TabBarVisibility {
  hidden: boolean;
  setHidden: (hidden: boolean) => void;
}

const Ctx = createContext<TabBarVisibility | null>(null);

export function TabBarVisibilityProvider({ children }: { children: ReactNode }) {
  const [hidden, setHidden] = useState(false);
  const value = useMemo(() => ({ hidden, setHidden }), [hidden]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useTabBarHidden(): boolean {
  return useContext(Ctx)?.hidden ?? false;
}

/** Hides the bottom bar while `sheetOpen` is true (tab screens that show an in-screen bottom sheet). */
export function useHideTabBarWhile(sheetOpen: boolean) {
  const setHidden = useContext(Ctx)?.setHidden;
  useEffect(() => {
    if (!setHidden) return;
    setHidden(sheetOpen);
    return () => setHidden(false);
  }, [sheetOpen, setHidden]);
}
