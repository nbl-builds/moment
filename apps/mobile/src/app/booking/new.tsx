import { colors, toLocalDate } from '@moment/shared';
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
 * ids from the cart), `planId` (Membership details "Join") or `groupPlanId`
 * (a group plan's "Book": the decided place for everyone going). Starts the
 * checkout and opens Confirm booking in its place. A time saved with the cart
 * is checked again first (no hold): if it was taken, Confirm picks the next
 * free time and a toast says so.
 */
export default function BookingEntry() {
  /** `method` / `methodId`: the payment method picked on Membership details (kind, and the saved method's id). */
  const { businessId = '', services, planId, method, methodId, groupPlanId } = useLocalSearchParams<{
    businessId?: string;
    services?: string;
    planId?: string;
    method?: string;
    methodId?: string;
    groupPlanId?: string;
  }>();
  const ids = (services ?? '').split(',').filter(Boolean);

  const start = useQuery({
    queryKey: ['booking', 'entry', businessId, services ?? '', planId ?? '', method ?? '', methodId ?? '', groupPlanId ?? ''],
    queryFn: async () => {
      if (groupPlanId) {
        await startGroupPlanBooking(groupPlanId);
        return true;
      }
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

/**
 * A group plan's booking: the decided place (else the top option) for
 * everyone going. Sessions: the first one on or after the plan's first day
 * with enough seats. Services: Confirm finds the first free time.
 */
async function startGroupPlanBooking(groupPlanId: string) {
  const plan = await api.plans.get(groupPlanId);
  if (plan.booking_id) throw new Error('This plan is already booked.');
  const option = plan.options.find((o) => o.id === plan.decided_option_id) ?? plan.options[0];
  if (!option) throw new Error('Pick a place for this plan first.');
  const listing = await api.catalog.getListing(option.listing_id);
  const going = Math.max(plan.people.length, 1);
  const groupPlan = { planId: plan.id, groupId: plan.group_id, going };

  if (listing.booking_mode === 'slot') {
    const slots = await api.bookings.upcomingSlots({ listingId: listing.id, days: 180 });
    const fits = slots.filter((s) => s.status === 'open' && s.capacity - s.seats_booked >= Math.min(going, listing.max_guests));
    const onDates = plan.start_date ? fits.find((s) => toLocalDate(s.starts_at) >= (plan.start_date as string)) : undefined;
    const slot = onDates ?? fits[0];
    if (!slot) throw new Error(`${listing.title} has no session with ${going} seats left. Pick another place.`);
    const seatsLeft = slot.capacity - slot.seats_booked;
    bookingDraft.start(
      {
        kind: 'slot',
        businessId: listing.business_id,
        listingId: listing.id,
        title: listing.title,
        slotId: slot.id,
        startsAt: slot.starts_at,
        endsAt: slot.ends_at,
        private: false,
        hostName: slot.staff?.display_name ?? null,
        maxGuests: Math.min(listing.max_guests, seatsLeft),
        minGuests: listing.min_guests,
        petsAllowed: listing.pets_allowed,
      },
      { adults: Math.min(going, listing.max_guests, seatsLeft) },
    );
  } else {
    bookingDraft.start({
      kind: 'services',
      businessId: listing.business_id,
      services: [
        {
          listingId: listing.id,
          title: listing.title,
          price: listing.price_amount,
          durationMinutes: listing.duration_minutes,
          homeVisit: isHomeVisit(listing, {}),
        },
      ],
      visit: null,
    });
  }
  bookingDraft.update({ groupPlan });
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
