import { ApiError, createBookingSchema, createCartSchema, priceBreakdown } from '@moment/shared';
import { api } from '@/lib/api';
import type { BookingDraft } from './draft';
import { applyForMembership, payForBookings, type PayKind } from './mock';

/** What Booking confirmed shows: booked, a request the provider accepts, or a membership request. */
export type ConfirmedKind = 'confirmed' | 'request' | 'membership';

export interface CheckoutResult {
  kind: ConfirmedKind;
  bookingIds: string[];
  /** The first booking's code ("MB-20418"), shown on the ticket. */
  code: string | null;
  /** Group plan bookings: the plan, whose Split payment opens next. */
  groupPlan?: { planId: string; groupId: string };
}

/** Why Confirm & Pay failed, and whether picking another time would help. */
export interface CheckoutError {
  message: string;
  /** The time or session was taken: offer to pick again. */
  repick: boolean;
}

/**
 * Confirm & Pay: books on the server (all or nothing, idempotent per
 * checkout), then takes payment through the payments mock. Request-to-book
 * bookings come back `pending`; instant ones `confirmed`.
 */
export async function submitCheckout(draft: BookingDraft, total: number, contactPhone: string | null): Promise<CheckoutResult> {
  const { item } = draft;
  const method = draft.paymentMethod as PayKind;
  const phone = contactPhone ?? undefined;

  if (item.kind === 'membership') {
    await applyForMembership({ planId: item.planId, method, amount: total });
    return { kind: 'membership', bookingIds: [], code: null };
  }

  const group = draft.groupPlan;
  let bookings: { id: string; status: string; code: string }[];
  if (group) {
    // One booking for everyone going, with the group's id; nobody pays here.
    const base = {
      guests: draft.guests,
      notes: draft.notes || undefined,
      couponCode: draft.couponCode ?? undefined,
      contactPhone: phone,
      groupId: group.groupId,
      idempotencyKey: draft.idempotencyKey,
    };
    const time = item.kind === 'services' ? item.visit?.times[0] : undefined;
    let form;
    if (item.kind === 'slot') form = createBookingSchema.parse({ ...base, mode: 'slot', listingId: item.listingId, slotId: item.slotId, private: item.private });
    else if (time) form = createBookingSchema.parse({ ...base, mode: 'appointment', listingId: time.listingId, startsAt: time.startsAt, staffId: time.staffId });
    else throw new ApiError('invalid', 'Pick an appointment time first.');
    const booking = await api.bookings.create(form);
    await api.plans.linkBooking(group.planId, booking.id);
    return { kind: booking.status === 'pending' ? 'request' : 'confirmed', bookingIds: [booking.id], code: booking.code, groupPlan: { planId: group.planId, groupId: group.groupId } };
  }
  if (item.kind === 'services') {
    if (!item.visit) throw new ApiError('invalid', 'Pick an appointment time first.');
    const form = createCartSchema.parse({
      services: item.visit.times.map((t) => ({ listingId: t.listingId, startsAt: t.startsAt, staffId: t.staffId })),
      notes: draft.notes || undefined,
      couponCode: draft.couponCode ?? undefined,
      contactPhone: phone,
      idempotencyKey: draft.idempotencyKey,
      visit: draft.address ?? undefined,
    });
    bookings = await api.bookings.createCart(form);
  } else {
    const form = createBookingSchema.parse({
      mode: 'slot',
      listingId: item.listingId,
      slotId: item.slotId,
      private: item.private,
      guests: draft.guests,
      notes: draft.notes || undefined,
      couponCode: draft.couponCode ?? undefined,
      contactPhone: phone,
      idempotencyKey: draft.idempotencyKey,
    });
    bookings = [await api.bookings.create(form)];
  }

  await payForBookings({ bookingIds: bookings.map((b) => b.id), amount: total, method, methodId: draft.paymentMethodId });
  return {
    kind: bookings.some((b) => b.status === 'pending') ? 'request' : 'confirmed',
    bookingIds: bookings.map((b) => b.id),
    code: bookings[0]?.code ?? null,
  };
}

export function checkoutError(e: unknown, kind: BookingDraft['item']['kind']): CheckoutError {
  if (e instanceof ApiError && e.code === 'conflict') {
    const fallback = kind === 'services' ? 'This time is no longer available.' : 'This session just filled up.';
    const message = /only 0 seats/i.test(e.message) ? 'This session is sold out.' : e.message || fallback;
    return { message: `${message} Pick another ${kind === 'services' ? 'time' : 'session'}.`, repick: true };
  }
  if (e instanceof ApiError && e.code === 'invalid') return { message: e.message, repick: false };
  return { message: e instanceof Error && e.message ? e.message : 'Something went wrong. Please try again.', repick: false };
}

/** Total charged, as shown on Price Details. */
export const checkoutTotal = (subtotal: number, discount: number) => priceBreakdown(subtotal, discount).total;
