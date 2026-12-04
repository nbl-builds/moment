// MOCK: referrals. There is no referrals backend yet; replace these with the
// real API (a per-user code plus invite rows) and keep the signatures.
// See docs/ROADMAP.md "To wire after UI".

export interface MyReferral {
  code: string;
  link: string;
}

export interface ReferralInvite {
  id: string;
  /** Invitee's name, or their phone number until they sign up. */
  name: string;
  /** pending: invited, not booked yet; joined: booked, both rewards paid. */
  status: 'pending' | 'joined';
  /** Reward in minor units (PKR), from config (`referrals.reward_amount`). */
  reward: number;
  invited_at: string;
  joined_at: string | null;
}

const DAY_MS = 86_400_000;
const ago = (days: number, hours = 0) => new Date(Date.now() - days * DAY_MS - hours * 3_600_000).toISOString();

export const referralLink = (code: string) => `https://moment.pk/r/${code}`;

export async function getMyReferral(displayName = ''): Promise<MyReferral> {
  await new Promise((resolve) => setTimeout(resolve, 200));
  // MOCK: a code from the first name; the real one is unique and stored on the server.
  const first = displayName.split(/\s+/)[0]?.replace(/[^a-z]/gi, '').toUpperCase() || 'MOMENT';
  const code = `${first.slice(0, 8)}25`;
  return { code, link: referralLink(code) };
}

/** Recent invites, newest first. `reward` is the configured amount. */
export async function listMyInvites(reward: number): Promise<ReferralInvite[]> {
  await new Promise((resolve) => setTimeout(resolve, 300));
  return [
    { id: 'inv-1', name: 'Sana Malik', status: 'joined', reward, invited_at: ago(5), joined_at: ago(2) },
    { id: 'inv-2', name: 'Usman Tariq', status: 'pending', reward, invited_at: ago(4), joined_at: null },
    { id: 'inv-3', name: 'Hamza Raza', status: 'joined', reward, invited_at: ago(15), joined_at: ago(12) },
    { id: 'inv-4', name: '+92 300 ••• 4512', status: 'pending', reward, invited_at: ago(20), joined_at: null },
    { id: 'inv-5', name: 'Zainab Qureshi', status: 'joined', reward, invited_at: ago(30), joined_at: ago(26) },
    { id: 'inv-6', name: 'Bilal Ahmed', status: 'pending', reward, invited_at: ago(41), joined_at: null },
  ];
}
