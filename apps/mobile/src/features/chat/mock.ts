// Mocks for Chat with provider until the backend has them (docs/ROADMAP.md,
// "To wire after UI"). Same signature the real call will have.

/**
 * "Usually replies in 10 min" (1996:3672). MOCK: there is no reply-time stat
 * yet. Replace with the provider's median first-reply time over the last 30
 * days (a view or RPC over `messages`), null when there isn't enough data.
 */
export async function getReplyMinutes(businessId: string): Promise<number | null> {
  await new Promise((resolve) => setTimeout(resolve, 150));
  return businessId ? 10 : null;
}

/** "10 min", "1 hr", "3 hrs". */
export function replyLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.round(minutes / 60);
  return `${h} hr${h === 1 ? '' : 's'}`;
}
