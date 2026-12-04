// Mocks for group plans until push notifications and a payment provider exist
// (docs/ROADMAP.md, "To wire after UI"). Same signatures the real calls will have.
import type { PayKind } from '@/features/booking/mock';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * "Nudge" on a checklist task, "Remind all", and "Remind 1 pending" on Split
 * payment. MOCK: push notifications are not built, so nothing is sent.
 * Replace with a `send_plan_reminder` edge function (push to the members).
 */
export async function sendPlanReminder(args: { planId: string; userIds: string[]; kind: 'task' | 'checklist' | 'payment'; taskId?: string }) {
  await wait(400);
  return { sent: args.userIds.length };
}

/**
 * Charge a member's share of a split payment. MOCK: no provider is chosen yet
 * (Pakistan: JazzCash, Easypaisa, Safepay...), so this returns a test ref and
 * charges nothing; the share is then marked paid with provider "mock".
 * Replace with the provider call; the server should mark the share paid by
 * webhook instead of the app.
 */
export async function chargeShare(args: { planId: string; amount: number; method: PayKind; methodId?: string | null }) {
  await wait(700);
  return { provider: 'mock', providerRef: `TEST-${Date.now().toString(36).toUpperCase()}`, amount: args.amount, method: args.method };
}
