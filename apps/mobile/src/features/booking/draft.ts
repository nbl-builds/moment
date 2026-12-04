import { useSyncExternalStore } from 'react';

// The checkout in progress (Confirm Reservation). Kept in memory so it
// survives the login sheet, the phone code screen and the pickers; one at a
// time, replaced when a new checkout starts.

export interface DraftGuests {
  adults: number;
  children: number;
  infants: number;
  pets: number;
}

export interface DraftService {
  listingId: string;
  title: string;
  price: number;
  durationMinutes: number;
  /** The pro comes to the customer (`listings.comes_to_you`, else the provider's). */
  homeVisit?: boolean;
}

/** Where the pro should come for home visits (`bookings.visit_area` / `visit_address`). */
export interface DraftAddress {
  area: string;
  address: string;
}

/** The picked visit for a services cart: one free time per service, back to back. */
export interface DraftVisit {
  startsAt: string;
  endsAt: string;
  times: { listingId: string; startsAt: string; staffId: string }[];
}

/** One booking line on Confirm, by entry flow. */
export type DraftItem =
  | { kind: 'services'; businessId: string; services: DraftService[]; visit: DraftVisit | null }
  | {
      kind: 'slot';
      businessId: string;
      listingId: string;
      title: string;
      slotId: string;
      startsAt: string;
      endsAt: string;
      private: boolean;
      hostName: string | null;
      maxGuests: number;
      minGuests: number;
      petsAllowed: boolean;
    }
  | { kind: 'membership'; businessId: string; planId: string; name: string; price: number; period: string };

export interface BookingDraft {
  item: DraftItem;
  guests: DraftGuests;
  notes: string;
  couponCode: string | null;
  /** card, jazzcash, easypaisa or wallet (Moment wallet). */
  paymentMethod: string;
  /** A saved method (`payment_methods.id`), when one was picked. */
  paymentMethodId: string | null;
  /** Home visits only. */
  address: DraftAddress | null;
  /** Same key on every retry of this checkout, so nothing is booked twice. */
  idempotencyKey: string;
  /**
   * Booking for a group plan (Plan detail "Book"): booked with the group's id,
   * then linked to the plan, and each person pays their share on Split payment.
   */
  groupPlan: { planId: string; groupId: string; going: number } | null;
}

let draft: BookingDraft | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

const newKey = () => `checkout-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

export const bookingDraft = {
  get: () => draft,
  start(item: DraftItem, guests?: Partial<DraftGuests>) {
    draft = {
      item,
      guests: { adults: 1, children: 0, infants: 0, pets: 0, ...guests },
      notes: '',
      couponCode: null,
      paymentMethod: 'card',
      paymentMethodId: null,
      address: null,
      idempotencyKey: newKey(),
      groupPlan: null,
    };
    emit();
  },
  update(patch: Partial<BookingDraft>) {
    if (!draft) return;
    // Anything that changes what is booked gets a fresh key.
    const changesBooking = 'item' in patch || 'guests' in patch || 'couponCode' in patch || 'address' in patch;
    draft = { ...draft, ...patch, ...(changesBooking ? { idempotencyKey: newKey() } : null) };
    emit();
  },
  clear() {
    draft = null;
    emit();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

export function useBookingDraft() {
  return useSyncExternalStore(bookingDraft.subscribe, bookingDraft.get);
}

export const guestCount = (g: DraftGuests) => g.adults + g.children;

/** "3 adults, 1 child" (Confirm booking 1993:3641). */
export function guestsLabel(g: DraftGuests) {
  const part = (n: number, one: string, many: string) => (n > 0 ? `${n} ${n === 1 ? one : many}` : null);
  return [part(g.adults, 'adult', 'adults'), part(g.children, 'child', 'children'), part(g.infants, 'infant', 'infants'), part(g.pets, 'pet', 'pets')]
    .filter(Boolean)
    .join(', ');
}

/** True when any service in the checkout is a home visit. */
export const needsAddress = (item: DraftItem) => item.kind === 'services' && item.services.some((s) => s.homeVisit);
