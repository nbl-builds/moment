import { useQueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';
import { useEffect, useState } from 'react';
import { showToast } from '@/components/toast';
import { useHideTabBarWhile } from '@/features/navigation/tab-bar-visibility';
import { LocationSheet } from '@/features/profile/components/location-sheet';
import { api } from '@/lib/api';
import { PermissionSheet } from './permission-sheet';

type Step = 'checking' | 'location' | 'area' | 'notifications' | 'done';

/**
 * After sign up: "See what's near you" then "Never miss a booking" (App Design 2
 * 2009:3485, 2009:3722), each only if the OS has not been asked yet. "Choose an
 * area instead" opens the city picker and saves the home city. Permission
 * prompts only; push tokens are registered later with notifications.
 */
export function OnboardingPermissions({ onFinished }: { onFinished?: () => void }) {
  const [step, setStep] = useState<Step>('checking');
  // The sheets draw inside Home: the bottom bar steps aside while one is open.
  useHideTabBarWhile(step === 'location' || step === 'area' || step === 'notifications');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const next = await firstStep();
      if (!cancelled) setStep(next);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (step === 'done') onFinished?.();
  }, [step, onFinished]);

  const queryClient = useQueryClient();
  const afterLocation = async () => setStep((await notificationsUndetermined()) ? 'notifications' : 'done');

  const saveArea = async (city: string) => {
    try {
      await api.profile.updateHomeCity(city);
      // Home's rails read the home city from `me`.
      await queryClient.invalidateQueries({ queryKey: ['me'] });
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Couldn’t save your city');
    }
    void afterLocation();
  };

  return (
    <>
      <PermissionSheet
        visible={step === 'location'}
        icon="v2-pin"
        title="See what’s near you"
        body="Moment uses your location to show nearby shops, solo pros and trips. We never share it."
        confirmLabel="Allow location"
        secondaryLabel="Choose an area instead"
        onConfirm={() => Location.requestForegroundPermissionsAsync()}
        onSecondary={() => setStep('area')}
        onDone={() => void afterLocation()}
      />
      <LocationSheet visible={step === 'area'} current={null} onPick={(city) => void saveArea(city)} onClose={() => void afterLocation()} />
      <PermissionSheet
        visible={step === 'notifications'}
        icon="v2-notification"
        title="Never miss a booking"
        body="Get reminders before appointments, booking updates and messages from your group."
        confirmLabel="Turn on notifications"
        secondaryLabel="Not now"
        onConfirm={() => Notifications.requestPermissionsAsync()}
        onDone={() => setStep('done')}
      />
    </>
  );
}

async function firstStep(): Promise<Step> {
  if (await locationUndetermined()) return 'location';
  if (await notificationsUndetermined()) return 'notifications';
  return 'done';
}

async function locationUndetermined(): Promise<boolean> {
  try {
    const { status, canAskAgain } = await Location.getForegroundPermissionsAsync();
    return status === Location.PermissionStatus.UNDETERMINED && canAskAgain;
  } catch {
    return false;
  }
}

async function notificationsUndetermined(): Promise<boolean> {
  try {
    const { status, canAskAgain } = await Notifications.getPermissionsAsync();
    return status === Notifications.PermissionStatus.UNDETERMINED && canAskAgain;
  } catch {
    return false;
  }
}
