import type { QueryClient } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { showToast } from '@/components/toast';

/**
 * For "Near me", the Distance slider and "Use my current location": asks for
 * location if needed and returns the device's position, or null (with a toast)
 * when it isn't allowed or can't be found. Refreshes `useUserPlace`.
 */
export async function ensureLocation(queryClient: QueryClient): Promise<{ lat: number; lng: number } | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== Location.PermissionStatus.GRANTED) {
      showToast('Allow location in Settings to search near you');
      return null;
    }
    const pos =
      (await Location.getLastKnownPositionAsync({ maxAge: 10 * 60 * 1000 })) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    queryClient.setQueryData(['device-location'], coords);
    return coords;
  } catch {
    showToast('Couldn’t find where you are. Try again or pick an area.');
    return null;
  }
}
