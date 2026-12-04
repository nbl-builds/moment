import { formatPrice, PAYMENT_METHODS, parsePriceInput, v2Colors, v2Opacity, v2Space, v2Wallet as W } from '@moment/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { showToast } from '@/components/toast';
import { BottomSheet, Button, ListRowTile, RadioRow, TextField, V2Text } from '@/components/v2';
import { methodTile, methodTitle, usePaymentMethods } from '@/features/payment-methods/queries';
import { depositToWallet, requestWithdrawal, type DepositInput } from '../mock';
import { addPendingDeposit } from '../queries';

/** Quick amounts in minor units: Rs 1,000 / 2,500 / 5,000. */
const QUICK = [100_000, 250_000, 500_000] as const;
const MIN = 10_000; // Rs 100
const MAX = 50_000_000; // Rs 500,000

const TILES: Record<string, string> = { card: 'CD', jazzcash: 'JC', easypaisa: 'EP' };

function amountError(text: string, amount: number | null, max = MAX): string | null {
  if (!text) return null;
  if (amount === null) return 'Enter an amount in rupees';
  if (amount < MIN) return `The minimum is ${formatPrice(MIN)}`;
  if (amount > max) return `The most you can use is ${formatPrice(max)}`;
  return null;
}

function AmountPicker({ text, onChange, error }: { text: string; onChange: (t: string) => void; error: string | null }) {
  const amount = parsePriceInput(text);
  return (
    <View style={styles.block}>
      <TextField
        label="Amount"
        value={text}
        onChangeText={(t) => onChange(t.replace(/[^\d,.]/g, ''))}
        placeholder="0"
        keyboardType="numeric"
        error={error}
        leading={
          <V2Text variant="body16Bold" color="dark">
            Rs
          </V2Text>
        }
        accessibilityLabel="Amount in rupees"
      />
      <View style={styles.quick}>
        {QUICK.map((q) => {
          const on = amount === q;
          return (
            <Pressable
              key={q}
              onPress={() => onChange(String(q / 100))}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              style={({ pressed }) => [styles.quickChip, { backgroundColor: on ? v2Colors.dark : v2Colors.bg }, pressed && styles.pressed]}
            >
              <V2Text variant="body12Bold" color={on ? 'lime' : 'dark'}>
                {formatPrice(q)}
              </V2Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

type Option = { id: string; tile: string; title: string; method: DepositInput['method'] };

/** Wallet > Add money (no frame; v2 sheet): amount, quick amounts, a method. Mock: nothing is charged, the top-up shows as pending. */
export function AddMoneySheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const saved = usePaymentMethods();
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const options: Option[] = saved.data?.length
    ? saved.data.map((m) => ({ id: m.id, tile: methodTile(m), title: methodTitle(m), method: { savedId: m.id, label: methodTitle(m) } }))
    : PAYMENT_METHODS.map((m) => ({ id: m.key, tile: TILES[m.key] ?? 'CD', title: m.label, method: { key: m.key, label: m.label } }));
  const pickedId = options.some((o) => o.id === picked) ? picked : (options[0]?.id ?? null);
  const option = options.find((o) => o.id === pickedId);
  const amount = parsePriceInput(text);
  const error = amountError(text, amount);
  const ready = amount !== null && !error && Boolean(option);

  const close = () => {
    setText('');
    onClose();
  };

  const submit = async () => {
    if (!ready || amount === null || !option) return;
    setBusy(true);
    try {
      addPendingDeposit(await depositToWallet({ amount, method: option.method }));
      showToast(`Adding ${formatPrice(amount)}. It shows once your bank confirms it.`);
      close();
    } catch {
      showToast('Couldn’t start the top-up. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet
      visible={visible}
      onRequestClose={close}
      title="Add money"
      subtitle="Top up your Moment wallet to pay for bookings in one tap."
      footer={<Button label={amount && !error ? `Add ${formatPrice(amount)}` : 'Add money'} onPress={() => void submit()} disabled={!ready} loading={busy} />}
    >
      <View style={styles.content}>
        <AmountPicker text={text} onChange={setText} error={error} />
        <V2Text variant="body16Bold" color="dark">
          Pay with
        </V2Text>
        <View style={styles.block}>
          {options.map((o) => (
            <RadioRow key={o.id} title={o.title} selected={o.id === pickedId} onPress={() => setPicked(o.id)} leading={(on) => <ListRowTile label={o.tile} lime={on} />} />
          ))}
        </View>
      </View>
    </BottomSheet>
  );
}

/**
 * Wallet > Withdraw (no frame; v2 sheet): amount up to the balance, to a saved
 * JazzCash or Easypaisa account. Mock: nothing moves (payout model undecided).
 */
export function WithdrawSheet({ visible, balance, onClose }: { visible: boolean; balance: number; onClose: () => void }) {
  const saved = usePaymentMethods();
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const accounts = (saved.data ?? []).filter((m) => m.method !== 'card');
  const pickedId = accounts.some((a) => a.id === picked) ? picked : (accounts[0]?.id ?? null);
  const account = accounts.find((a) => a.id === pickedId);
  const amount = parsePriceInput(text);
  const error = amountError(text, amount, balance);
  const ready = amount !== null && !error && Boolean(account);

  const close = () => {
    setText('');
    onClose();
  };

  const submit = async () => {
    if (!ready || amount === null || !account) return;
    setBusy(true);
    try {
      await requestWithdrawal({ amount, methodId: account.id, label: methodTitle(account) });
      showToast(`We’ll send ${formatPrice(amount)} to ${methodTitle(account)} within 2 working days.`);
      close();
    } catch {
      showToast('Couldn’t start the withdrawal. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet
      visible={visible}
      onRequestClose={close}
      title="Withdraw"
      subtitle={`Available ${formatPrice(balance)}. Money goes to your JazzCash or Easypaisa account.`}
      footer={
        accounts.length || !saved.isSuccess ? (
          <Button label="Withdraw" onPress={() => void submit()} disabled={!ready} loading={busy} />
        ) : (
          <Button
            label="Add JazzCash or Easypaisa"
            onPress={() => {
              close();
              router.push('/payment-methods');
            }}
          />
        )
      }
    >
      <View style={styles.content}>
        {balance <= 0 ? (
          <V2Text variant="body14Medium" color="muted">
            Your wallet is empty. Refunds and top-ups land here.
          </V2Text>
        ) : (
          <AmountPicker text={text} onChange={setText} error={error} />
        )}
        {accounts.length ? (
          <>
            <V2Text variant="body16Bold" color="dark">
              Send to
            </V2Text>
            <View style={styles.block}>
              {accounts.map((a) => (
                <RadioRow key={a.id} title={methodTitle(a)} selected={a.id === pickedId} onPress={() => setPicked(a.id)} leading={(on) => <ListRowTile label={methodTile(a)} lime={on} />} />
              ))}
            </View>
          </>
        ) : saved.isPending ? (
          <ActivityIndicator color={v2Colors.dark} accessibilityLabel="Loading your accounts" />
        ) : saved.isError ? (
          <Pressable onPress={() => void saved.refetch()} accessibilityRole="button">
            <V2Text variant="body14Medium" color="orangeText">
              Couldn’t load your accounts. Tap to try again.
            </V2Text>
          </Pressable>
        ) : (
          <V2Text variant="body14Medium" color="muted">
            Save a JazzCash or Easypaisa account in Payment methods first.
          </V2Text>
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { gap: v2Space.stack },
  block: { gap: W.quickGap },
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: W.quickGap },
  quickChip: { paddingHorizontal: W.quickX, paddingVertical: W.quickY, borderRadius: W.quickRadius },
  pressed: { opacity: v2Opacity.pressed },
});
