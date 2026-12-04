import { isApiError } from '@moment/shared';
import { router } from 'expo-router';
import { showToast } from '@/components/toast';

/** Toast for a failed join; a verified-only group offers the Verify identity screen. */
export function toastJoinError(e: unknown) {
  if (isApiError(e) && e.code === 'forbidden' && /verified/i.test(e.message)) {
    showToast('This group is for verified members', { label: 'Verify', onPress: () => router.push('/me/verify') });
    return;
  }
  showToast(isApiError(e) ? e.userMessage : 'Couldn’t join the group. Please try again.');
}
