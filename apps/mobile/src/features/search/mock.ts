// Mocks for Search until the backend supports them (see docs/ROADMAP.md,
// "To wire after UI"). Same signatures as the real calls will have.

/**
 * Which of these listings can be booked on a day (the When sheet).
 * MOCK: there is no availability search yet (slots and staff schedules exist,
 * but no RPC answers "free on this day"), so every listing counts as available.
 * Replace with a search RPC; the signature stays.
 */
export async function availableListingIds(listingIds: string[], _day: string): Promise<Set<string>> {
  return new Set(listingIds);
}
