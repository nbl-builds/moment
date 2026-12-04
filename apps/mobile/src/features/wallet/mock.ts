import type { PaymentMethodKey } from '@moment/shared';

// MOCK: wallet top-ups. Nothing is charged. Replace with the real deposit call
// (payment provider checkout + server-side wallet credit) when payments land.
// See docs/ROADMAP.md "To wire after UI".

export interface DepositInput {
  /** Minor units (Rs 1,000 = 100000). */
  amount: number;
  /** A saved payment method id, or a method key for a one-off payment. */
  method: { savedId: string; label: string } | { key: PaymentMethodKey; label: string };
}

export interface PendingDeposit {
  id: string;
  amount: number;
  currency: 'PKR';
  description: string;
  status: 'pending';
  created_at: string;
}

/** Starts a wallet deposit. The money shows up once the provider confirms it. */
export async function depositToWallet({ amount, method }: DepositInput): Promise<PendingDeposit> {
  await new Promise((resolve) => setTimeout(resolve, 700));
  return {
    id: `mock-deposit-${Date.now()}`,
    amount,
    currency: 'PKR',
    description: `Deposit from ${method.label}`,
    status: 'pending',
    created_at: new Date().toISOString(),
  };
}

export interface WithdrawalInput {
  /** Minor units. */
  amount: number;
  /** Saved JazzCash / Easypaisa account the money goes to. */
  methodId: string;
  label: string;
}

/**
 * MOCK: wallet withdrawals (Wallet "Withdraw" 2014:2815). Nothing moves: the
 * payout model is undecided (plan section 8). Replace with a withdrawal
 * request RPC when payments land. See docs/ROADMAP.md "To wire after UI".
 */
export async function requestWithdrawal({ amount, label }: WithdrawalInput): Promise<{ id: string; amount: number; label: string }> {
  await new Promise((resolve) => setTimeout(resolve, 700));
  return { id: `mock-withdrawal-${Date.now()}`, amount, label };
}
