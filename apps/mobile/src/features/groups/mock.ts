// Mocks for Groups home until Phase 8b builds plans, votes and split payments
// (docs/ROADMAP.md, "To wire after UI"). Same signatures the real calls will have.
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
 * What is happening in a group (plans, votes, payments). MOCK: there are no
 * plans or split payments yet (Phase 8b), so every group has none and rows
 * fall back to the group's description. Replace with a `group_activity(ids)`
 * RPC once plans and payments exist.
 */
export function groupActivity(_groupId: string): GroupActivity {
  return NONE;
}
