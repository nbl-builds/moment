import { Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold, useFonts } from '@expo-google-fonts/manrope';
import { v2Colors } from '@moment/shared';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack, usePathname } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useState } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AuthBypassBadge } from '@/components/auth-bypass-badge';
import { BrandSplash } from '@/components/brand-splash';
import { DevComponentsButton } from '@/components/dev-components-button';
import { ToastHost } from '@/components/toast';
import { LoginSheetProvider } from '@/features/auth/login-sheet-provider';
import { BucketSheetsProvider } from '@/features/bucket-list/bucket-sheets';
import { SuggestSheetProvider } from '@/features/groups/suggest-sheet';
import { useLiveBookings } from '@/features/bookings/queries';
import { useReminderTaps } from '@/features/plans/reminders';
import { queryClient } from '@/lib/query-client';
import { useAppStatusBar } from '@/lib/status-bar';

/** How long the splash stays up after the app has drawn it. */
const SPLASH_HOLD_MS = 2000;

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });
  const [holdDone, setHoldDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setHoldDone(true), SPLASH_HOLD_MS);
    return () => clearTimeout(timer);
  }, []);

  // The JS splash matches the native one exactly, so hide the native one as
  // soon as ours is on screen: no flash between them.
  const onSplashLayout = useCallback(() => {
    SplashScreen.hideAsync();
  }, []);

  const appReady = fontsLoaded || Boolean(fontError);
  const showSplash = !appReady || !holdDone;
  useAppStatusBar(usePathname(), showSplash);

  return (
    <QueryClientProvider client={queryClient}>
      <GestureHandlerRootView style={{ flex: 1 }}>
        {appReady && (
          <LoginSheetProvider>
            <SuggestSheetProvider>
              <BucketSheetsProvider>
                <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: v2Colors.dark } }} />
              </BucketSheetsProvider>
            </SuggestSheetProvider>
          </LoginSheetProvider>
        )}
        {showSplash && <BrandSplash onLayout={onSplashLayout} />}
        {appReady && !showSplash && <AuthBypassBadge />}
        {appReady && !showSplash && <DevComponentsButton />}
        {appReady && <ToastHost />}
        {appReady && <LiveBookings />}
        {appReady && !showSplash && <ReminderTaps />}
      </GestureHandlerRootView>
    </QueryClientProvider>
  );
}

/** Opens a plan's Checklist from a tapped checklist reminder (local notification). */
function ReminderTaps() {
  useReminderTaps();
  return null;
}

/** Keeps bookings and chat badges live on every screen (private user:<id> Realtime topic). */
function LiveBookings() {
  useLiveBookings();
  return null;
}
