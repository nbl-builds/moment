import { colors } from '@moment/shared';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Button } from '@/components/ui';
import { showToast } from '@/components/toast';
import { toDraftVisit } from '@/features/booking/chain';
import { bookingDraft, type DraftVisit } from '@/features/booking/draft';
import { clock, shortDay } from '@/features/booking/format';
import { stillFree } from '@/features/booking/queries';
import { serviceCart } from '@/features/business/cart';
import { isHomeVisit, planPeriodLabel } from '@/features/business/labels';
import { ComingNext } from '@/features/placeholders/coming-next';
import { api } from '@/lib/api';

/**
 * Booking entry from a business page or the Cart: `services` (comma-separated
 * ids from the cart) or `planId` (Membership details "Join"). Starts the
 * checkout and opens Confirm booking in its place. A time saved with the cart
 * is checked again first (no hold): if it was taken, Confirm picks the next
 * free time and a toast says so.
 */
export default function BookingEntry() {
  /** `method` / `methodId`: the payment method picked on Membership details (kind, and the saved method's id). */
  const { businessId, services, planId, method, methodId } = useLocalSearchParams<{
    businessId: string;
    services?: string;
    planId?: string;
    method?: string;
    methodId?: string;
  }>();
  const ids = (services ?? '').split(',').filter(Boolean);

  const start = useQuery({
    queryKey: ['booking', 'entry', businessId, services ?? '', planId ?? '', method ?? '', methodId ?? ''],
    queryFn: async () => {
      if (planId) {
        const plan = await api.catalog.getMembershipPlan(planId);
        bookingDraft.start({
          kind: 'membership',
          businessId: plan.business_id ?? businessId,
          planId: plan.id,
          name: plan.name,
          price: plan.price_amount,
          period: planPeriodLabel(plan.interval),
        });
        if (method) bookingDraft.update({ paymentMethod: method, paymentMethodId: methodId && methodId !== method ? methodId : null });
        return true;
      }
      const all = await api.catalog.listBusinessServices(businessId);
      const picked = ids.map((id) => all.find((s) => s.id === id)).filter((s) => s !== undefined);
      if (picked.length === 0) throw new Error('These services are no longer available.');
      const pickedIds = picked.map((s) => s.id);
      const saved = serviceCart.draft(businessId);
      let visit: DraftVisit | null = null;
      if (saved?.visit && pickedIds.length === saved.services.length && pickedIds.every((id) => saved.services.includes(id))) {
        const free = await stillFree(pickedIds, saved.visit.startsAt);
        if (free) visit = toDraftVisit(free, pickedIds);
        else showToast(`${shortDay(saved.visit.startsAt)} at ${clock(saved.visit.startsAt)} isn’t free any more. Here’s the next free time.`);
      }
      bookingDraft.start({
        kind: 'services',
        businessId,
        services: picked.map((s) => ({
          listingId: s.id,
          title: s.title,
          price: s.price_amount,
          durationMinutes: s.duration_minutes,
          homeVisit: isHomeVisit(s, s.business),
        })),
        visit,
      });
      return true;
    },
    gcTime: 0,
    retry: 1,
  });

  useEffect(() => {
    if (start.data) router.replace('/booking/confirm');
  }, [start.data]);

  if (start.isError) {
    return (
      <ComingNext title="Booking" note={start.error instanceof Error ? start.error.message : 'Couldn’t start the booking.'}>
        <Button label="Try again" variant="dark" size="small" onPress={() => start.refetch()} style={styles.retry} />
      </ComingNext>
    );
  }
  return (
    <View style={styles.loading}>
      <ActivityIndicator color={colors.secondary} />
    </View>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.backgroundMuted,
  },
  retry: {
    alignSelf: 'flex-start',
    marginTop: 24,
  },
});
