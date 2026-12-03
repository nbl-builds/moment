import { formatPrice, PAYMENT_METHODS } from '@moment/shared';
import { useSession } from '@/features/auth/use-session';
import { methodExpiry, usePaymentMethods, type SavedPaymentMethod } from '@/features/payment-methods/queries';
import { useWalletBalance } from '@/features/wallet/queries';
import type { BookingDraft } from './draft';
import type { PayKind } from './mock';

/** One row of "Pay with" (Payment method sheet 1994:4319). */
export interface PayOption {
  /** The saved method's id, or the kind for methods not saved yet. */
  id: string;
  kind: PayKind;
  savedId: string | null;
  /** "MC", "JC", "EP", "MW" on the small tile. */
  tile: string;
  /** "Mastercard ···· 6497", "JazzCash", "Moment wallet". */
  title: string;
  /** "Expires 08/28", "Not linked yet", "Balance Rs 1,250". */
  subtitle: string;
  /** The Moment wallet when the balance doesn't cover the total. */
  disabled: boolean;
}

const LABEL: Record<PayKind, string> = {
  ...Object.fromEntries(PAYMENT_METHODS.map((m) => [m.key, m.label])),
  wallet: 'Moment wallet',
} as Record<PayKind, string>;

const BRAND_TILES: Record<string, string> = { Visa: 'VI', Mastercard: 'MC', Amex: 'AX', UnionPay: 'UP' };
const KIND_TILES: Record<PayKind, string> = { card: 'CD', jazzcash: 'JC', easypaisa: 'EP', wallet: 'MW' };

function savedOption(m: SavedPaymentMethod): PayOption {
  const kind = (m.method in KIND_TILES ? m.method : 'card') as PayKind;
  const card = kind === 'card';
  return {
    id: m.id,
    kind,
    savedId: m.id,
    tile: card ? (BRAND_TILES[m.brand ?? ''] ?? KIND_TILES.card) : KIND_TILES[kind],
    title: card ? `${m.brand ?? 'Card'} ···· ${m.last4}` : LABEL[kind],
    subtitle: card ? (methodExpiry(m) ?? 'Debit or credit card') : `···· ${m.last4}`,
    disabled: false,
  };
}

/**
 * Pay with: saved methods first (default on top), then the card and wallets
 * not saved yet, then the Moment wallet. Payments are mocked
 * (features/booking/mock.ts).
 */
export function usePayOptions(total: number | null) {
  const signedIn = Boolean(useSession());
  const methods = usePaymentMethods();
  const balance = useWalletBalance();
  const saved = [...(methods.data ?? [])].sort((a, b) => Number(b.is_default) - Number(a.is_default));

  const options: PayOption[] = [
    ...saved.map(savedOption),
    ...PAYMENT_METHODS.filter((m) => !saved.some((s) => s.method === m.key)).map(
      (m): PayOption => ({
        id: m.key,
        kind: m.key,
        savedId: null,
        tile: KIND_TILES[m.key],
        title: m.label,
        subtitle: m.key === 'card' ? 'Debit or credit card' : 'Not linked yet',
        disabled: false,
      }),
    ),
  ];
  if (signedIn) {
    const amount = balance.data ?? 0;
    const short = total !== null && amount < total;
    options.push({
      id: 'wallet',
      kind: 'wallet',
      savedId: null,
      tile: KIND_TILES.wallet,
      title: LABEL.wallet,
      subtitle: `Balance ${formatPrice(amount)}${short ? ', not enough for this booking' : ''}`,
      disabled: short,
    });
  }
  return { options, loading: methods.isPending && signedIn };
}

/**
 * The option a checkout pays with: the one picked, else the default saved
 * method, else the first option.
 */
export function chosenPayOption(draft: Pick<BookingDraft, 'paymentMethod' | 'paymentMethodId'>, options: PayOption[]): PayOption | undefined {
  if (draft.paymentMethodId) {
    const saved = options.find((o) => o.savedId === draft.paymentMethodId);
    if (saved) return saved;
  }
  const explicit = options.find((o) => !o.savedId && o.kind === draft.paymentMethod);
  // A new checkout starts on "card": prefer the saved default when there is one.
  if (draft.paymentMethod === 'card' && !draft.paymentMethodId && options[0]?.savedId) return options[0];
  return explicit ?? options.find((o) => o.kind === draft.paymentMethod) ?? options[0];
}

/** "Mastercard", "JazzCash", "Moment wallet" ("Paid with ..."). */
export const payKindLabel = (o: PayOption | undefined) => (o ? (o.kind === 'card' && o.savedId ? o.title.split(' ····')[0]! : LABEL[o.kind]) : 'Card');
