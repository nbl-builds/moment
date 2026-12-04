// Mocks for Groups home until Phase 8c builds plans and split payments
// (docs/ROADMAP.md, "To wire after UI"). Same signatures the real calls will have.
// "Voting now" is real (open suggestions, see `votingActivity`).
import type { PillVariant } from '@/components/v2';

export interface GroupActivity {
  /** Status pill on a group row: "Voting now" (orange), "1 plan" (soft lime). */
  pill: { label: string; variant: PillVariant } | null;
  /** Second line on a row: "Fairy Meadows vs Naran · 2 votes left". */
  line: string | null;
  /** Chip on the Coming up card: "3 of 4 paid". */
  paid: { paid: number; total: number } | null;
}

const NONE: GroupActivity = { pill: null, line: null, paid: null };

/**
 * Plans and payments in a group. MOCK: there are no plans or split payments
 * yet (Phase 8c), so every group has none. Replace with a
 * `group_activity(ids)` RPC once plans and payments exist.
 */
export function groupActivity(_groupId: string): GroupActivity {
  return NONE;
}

/**
 * "Voting now" from a group's open suggestions (newest first): "Fairy Meadows
 * vs Naran · 2 votes left". Null when nothing is open.
 */
export function votingActivity(open: { title: string; voters: number }[], members: number): Pick<GroupActivity, 'pill' | 'line'> | null {
  const [first, second] = open;
  if (!first) return null;
  const left = Math.max(members - first.voters, 0);
  const what = second ? `${first.title} vs ${second.title}` : first.title;
  return { pill: { label: 'Voting now', variant: 'orangeSoft' }, line: left ? `${what} · ${left} ${left === 1 ? 'vote' : 'votes'} left` : `${what} · everyone voted` };
}
