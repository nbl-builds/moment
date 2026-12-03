import type { Enums } from '@moment/shared';

export type BookingStatus = Enums<'booking_status'>;

/** Pending or confirmed: can still be cancelled (or rescheduled) before it starts. */
export const isActive = (status: BookingStatus) => status === 'pending' || status === 'confirmed';
