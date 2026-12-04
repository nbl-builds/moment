import type { BookTripSeatsResult, TripPayerMode } from '@moment/shared';
import { payForBookings } from '@/features/booking/mock';
import type { PayOption } from '@/features/booking/payment';
import { chargeShare } from '@/features/plans/mock';
import { api } from '@/lib/api';

/**
 * Pay for seats just booked with `book_trip_seats`. Payments are mocked:
 * - Just me: the booking payments mock (nothing is charged; the booking stays unpaid until a provider exists).
 * - With my group, each pays: my own share of the split (Phase 8c), marked paid with provider "mock".
 * - With my group, I pay: one mocked charge for the total, then every share is covered by me.
 * Friends join the trip group as their share is paid (database trigger).
 */
export async function payForSeats(args: {
  booking: BookTripSeatsResult;
  payer: TripPayerMode | null;
  option: PayOption;
  me: string;
}): Promise<void> {
  const { booking, payer, option, me } = args;
  if (!booking.plan_id) {
    await payForBookings({ bookingIds: [booking.booking_id], amount: booking.total_amount, method: option.kind, methodId: option.savedId });
    return;
  }
  const plan = await api.plans.get(booking.plan_id);
  const pending = (plan.split?.shares ?? []).filter((s) => s.status === 'pending');
  const mine = pending.filter((s) => s.user_id === me);
  const toPay = payer === 'one' ? pending : mine;
  if (!toPay.length) return;
  const amount = toPay.reduce((sum, s) => sum + s.amount, 0);
  const charge = await chargeShare({ planId: booking.plan_id, amount, method: option.kind, methodId: option.savedId });
  for (const share of toPay) {
    await api.plans.payShare(booking.plan_id, {
      userId: share.user_id === me ? undefined : share.user_id,
      provider: charge.provider,
      providerRef: charge.providerRef,
    });
  }
}
