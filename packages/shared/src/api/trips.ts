import { requireUserId, unwrap, unwrapRequired, type MomentSupabaseClient } from './errors';

// Group Trips (App Design 2: Group Trips tab 1977:4327, Tour detail 2011:2582,
// Book seats 2012:2446, Seats booked 2012:2524, Trip group (hosted) 2012:2588).
// A trip is a listing (experience, slot mode); a departure is a slot. Booking
// goes through `book_trip_seats` (create_booking + the Phase 8c split payment
// for groups + the hosted trip group). Payments stay mocked: pay with
// `api.plans.payShare` (groups) or the booking payments mock (solo).

/** One upcoming departure on Tour detail. */
export interface TripDeparture {
  id: string;
  starts_at: string;
  ends_at: string;
  capacity: number;
  seats_booked: number;
  seats_left: number;
  /** False once bookings for it have closed (the listing's cut-off). */
  bookable: boolean;
  trip_group_id: string | null;
  /** Up to five travellers already in the trip group: first names and photos only. */
  travellers: { first_name: string; avatar_url: string | null }[];
}

export interface TripDepartures {
  /** Past departures the host ran with travellers ("62 trips run"). */
  trips_run: number;
  departures: TripDeparture[];
}

/** Each traveller pays their own seat (split payment), or the booker pays for everyone. */
export type TripPayerMode = 'each' | 'one';

export interface BookTripSeatsInput {
  slotId: string;
  seats: number;
  /** "With my group": one of my groups. Omit for "Just me". */
  groupId?: string;
  payerMode?: TripPayerMode;
  notes?: string;
  idempotencyKey?: string;
}

export interface BookTripSeatsResult {
  booking_id: string;
  code: string;
  status: 'pending' | 'confirmed';
  total_amount: number;
  currency: string;
  /** Group bookings: the group plan holding the booking and its split. */
  plan_id: string | null;
  /** True when the booking started a new plan (else it went on the group's plan for this trip). */
  new_plan: boolean;
  /** The departure's hosted trip group (null when the host has no account yet). */
  trip_group_id: string | null;
}

/** Hosted trip group with its departure, trip and host. */
export const TRIP_GROUP_SELECT = `
  id, name, owner_id, cover_url, trip_slot_id, host_business_id,
  slot:slots!groups_trip_slot_id_fkey(id, starts_at, ends_at, capacity, seats_booked,
    listing:listings(id, slug, title, city, meeting_point_notes, what_to_bring,
      media:listing_media(url, sort_order),
      itinerary:listing_itinerary_steps(position, day_from, day_to, title, description))),
  host:businesses!groups_host_business_id_fkey(id, slug, name, logo_url, is_verified, provider_type)
` as const;

export function createTripsApi(db: MomentSupabaseClient) {
  return {
    /** Tour detail: upcoming departures with seats and travellers, and the host's trips run. Guests too. */
    departures: async (listingId: string): Promise<TripDepartures> => {
      const data = await unwrap(db.rpc('trip_departures', { p_listing_id: listingId }));
      return (data as unknown as TripDepartures | null) ?? { trips_run: 0, departures: [] };
    },

    /**
     * Book seats. One booking for the seats (no double booking: one per person
     * and departure); with a group it goes on the group's plan for this trip
     * (or a new one) and opens the split. The booker joins the trip group.
     * Retrying with the same idempotency key returns the same booking.
     */
    book: async (input: BookTripSeatsInput): Promise<BookTripSeatsResult> => {
      const data = await unwrap(
        db.rpc('book_trip_seats', {
          p_slot_id: input.slotId,
          p_seats: input.seats,
          p_group_id: input.groupId,
          p_payer_mode: input.groupId ? input.payerMode : undefined,
          p_notes: input.notes,
          p_idempotency_key: input.idempotencyKey,
        }),
      );
      return data as unknown as BookTripSeatsResult;
    },

    /** My hosted trip groups whose trip has not ended, soonest first ("Your next trip"). */
    mine: () => unwrap(db.rpc('my_trip_groups')),

    /** Trip group (hosted): the group, its departure, trip and host. Clients sort the itinerary by position. */
    group: (groupId: string) =>
      unwrapRequired(
        db
          .from('groups')
          .select(TRIP_GROUP_SELECT)
          .eq('id', groupId)
          .not('trip_slot_id', 'is', null)
          .maybeSingle(),
        'Trip group',
      ),

    /** Host updates, pinned first, newest first. */
    updates: (groupId: string) =>
      unwrap(
        db
          .from('trip_updates')
          .select('id, body, pinned, created_at, author_id')
          .eq('group_id', groupId)
          .order('pinned', { ascending: false })
          .order('created_at', { ascending: false }),
      ),

    /** "What to bring": the items I have packed. */
    packed: async (groupId: string) => {
      const userId = await requireUserId(db);
      const rows = await unwrap(db.from('trip_packing_ticks').select('item').eq('group_id', groupId).eq('user_id', userId));
      return rows.map((r) => r.item);
    },

    /** Tick or untick an item on my list. */
    setPacked: async (groupId: string, item: string, packed: boolean) => {
      const userId = await requireUserId(db);
      if (packed) {
        return unwrap(db.from('trip_packing_ticks').upsert({ group_id: groupId, user_id: userId, item }, { onConflict: 'group_id,user_id,item', ignoreDuplicates: true }));
      }
      return unwrap(db.from('trip_packing_ticks').delete().eq('group_id', groupId).eq('user_id', userId).eq('item', item));
    },
  };
}
