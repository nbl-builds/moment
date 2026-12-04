import { addWalletSchema, formatPkPhoneInput, formatPrice, v2Colors, v2Opacity, v2PaymentMethods as P, v2Space, type PaymentMethodKey } from '@moment/shared';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { APPLE_PAY_ENABLED } from '@/lib/flags';
import { Icon } from '@/components/ui';
import { BackButton, BottomSheet, Button, EmptyState, ListCard, ListRow, ListRowTile, PageTitle, Pill, TextField, V2Text } from '@/components/v2';
import { ConfirmSheet } from '@/features/groups/components/confirm-sheet';
import { tokenize } from '@/features/payment-methods/mock';
import { methodExpiry, methodTile, usePaymentMethodMutations, usePaymentMethods, type SavedPaymentMethod } from '@/features/payment-methods/queries';
import { useWalletBalance } from '@/features/wallet/queries';

const MASTERCARD = require('../../../assets/icons/v2-mastercard.svg');

type Choice = 'card' | 'jazzcash' | 'easypaisa' | 'applepay';

/** "Choose one" (2015:2654). Apple Pay is hidden behind APPLE_PAY_ENABLED (not available in Pakistan yet). */
const CHOICES: { key: Choice; title: string; subtitle: string }[] = [
  { key: 'card', title: 'Debit or credit card', subtitle: 'Visa, Mastercard, UnionPay' },
  { key: 'jazzcash', title: 'JazzCash', subtitle: 'Pay from your mobile wallet' },
  { key: 'easypaisa', title: 'Easypaisa', subtitle: 'Pay from your mobile wallet' },
  ...(Platform.OS === 'ios' && APPLE_PAY_ENABLED ? [{ key: 'applepay' as const, title: 'Apple Pay', subtitle: 'Fast checkout on iPhone' }] : []),
];

const WALLET_NAMES: Record<string, string> = { jazzcash: 'JazzCash', easypaisa: 'Easypaisa' };

/** "Visa ending 1289", "JazzCash". */
function rowTitle(m: SavedPaymentMethod) {
  return m.method === 'card' ? `${m.brand ?? 'Card'} ending ${m.last4}` : (WALLET_NAMES[m.method] ?? m.method);
}
/** "Expires 03/28", "0300 ••• 4421". */
function rowSubtitle(m: SavedPaymentMethod) {
  return m.method === 'card' ? (methodExpiry(m) ?? 'Debit or credit card') : `03•• ••• ${m.last4}`;
}

/**
 * Payment methods (2015:2542; empty 2015:2615): the default method as a card,
 * the others and the Moment wallet in a list (⋯ to make default or remove),
 * and "+ Add payment method". Adding is mocked: only a token and display
 * details are saved (features/payment-methods/mock.ts).
 */
export default function PaymentMethodsScreen() {
  const insets = useSafeAreaInsets();
  const methods = usePaymentMethods();
  const balance = useWalletBalance();
  const { setDefault, remove } = usePaymentMethodMutations();
  const [choose, setChoose] = useState(false);
  const [wallet, setWallet] = useState<'jazzcash' | 'easypaisa' | null>(null);
  const [actions, setActions] = useState<SavedPaymentMethod | null>(null);
  const [removing, setRemoving] = useState<SavedPaymentMethod | null>(null);

  const pick = (key: Choice) => {
    setChoose(false);
    if (key === 'card') router.push('/payment-methods/card');
    else if (key === 'applepay') showToast('Apple Pay comes with our payment partner. Add a card for now.');
    else setWallet(key);
  };

  const list = methods.data ?? [];
  const main = list.find((m) => m.is_default) ?? list[0];
  const others = list.filter((m) => m !== main);

  let body;
  if (methods.isPending) body = <ActivityIndicator color={v2Colors.dark} />;
  else if (methods.isError)
    body = <EmptyState title="Couldn’t load your payment methods" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void methods.refetch() }} />;
  else if (!main)
    body = (
      <View style={styles.content}>
        <View style={styles.empty}>
          <View style={styles.emptyTile}>
            <Icon name="v2-cart" size={P.emptyIcon} v2Color="dark" />
          </View>
          <V2Text variant="h3" color="dark" align="center">
            No payment method yet
          </V2Text>
          <V2Text variant="body14Medium" color="muted" align="center">
            Add a card or wallet so booking takes one tap.
          </V2Text>
        </View>
        <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
          Choose one
        </V2Text>
        <ChoiceList onPick={pick} />
      </View>
    );
  else
    body = (
      <View style={styles.content}>
        <CardVisual method={main} />
        <ListCard>
          {others.map((m) => (
            <ListRow
              key={m.id}
              title={rowTitle(m)}
              subtitle={rowSubtitle(m)}
              leading={<ListRowTile label={methodTile(m)} />}
              trailing={<More label={`Options for ${rowTitle(m)}`} onPress={() => setActions(m)} />}
            />
          ))}
          <ListRow
            title="Moment wallet"
            subtitle={balance.data == null ? 'Your balance' : `${formatPrice(balance.data)} available`}
            leading={<ListRowTile label="MW" />}
            trailing={<More label="Open your wallet" onPress={() => router.push('/wallet')} />}
          />
        </ListCard>
        <Pressable onPress={() => setChoose(true)} accessibilityRole="button" style={({ pressed }) => [styles.add, pressed && styles.pressed]}>
          <V2Text variant="body15Bold" color="dark">
            +  Add payment method
          </V2Text>
        </Pressable>
        <View style={styles.mainActions}>
          <Pressable onPress={() => setActions(main)} accessibilityRole="button" hitSlop={8}>
            <V2Text variant="body14Bold" color="muted">
              {`Manage ${rowTitle(main)}`}
            </V2Text>
          </Pressable>
        </View>
      </View>
    );

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: insets.bottom + v2Space.screenBottom }}
        refreshControl={<RefreshControl refreshing={methods.isRefetching} onRefresh={() => void methods.refetch()} tintColor={v2Colors.dark} />}
        showsVerticalScrollIndicator={false}
      >
        <BackButton />
        <PageTitle title="Payment methods" subtitle={main ? 'Pick how you pay for bookings and group trips.' : undefined} />
        {body}
      </ScrollView>

      <BottomSheet visible={choose} onRequestClose={() => setChoose(false)} title="Add payment method">
        <ChoiceList onPick={pick} grey />
      </BottomSheet>
      <WalletSheet kind={wallet} onClose={() => setWallet(null)} />
      <BottomSheet visible={actions !== null} onRequestClose={() => setActions(null)} title={actions ? rowTitle(actions) : ''} subtitle={actions ? rowSubtitle(actions) : undefined}>
        <View style={styles.sheetButtons}>
          {actions && !actions.is_default ? (
            <Button
              label="Make default"
              onPress={() => {
                const m = actions;
                setActions(null);
                setDefault.mutate(m.id, { onSuccess: () => showToast(`${rowTitle(m)} is now your default`), onError: () => showToast('Couldn’t change your default. Try again.') });
              }}
            />
          ) : null}
          <Button
            label="Remove"
            variant="danger"
            onPress={() => {
              setRemoving(actions);
              setActions(null);
            }}
          />
        </View>
      </BottomSheet>
      <ConfirmSheet
        visible={removing !== null}
        title={`Remove ${removing ? rowTitle(removing) : ''}?`}
        body="You can add it again any time."
        confirmLabel="Remove"
        loading={remove.isPending}
        onConfirm={() => {
          const m = removing;
          if (!m) return;
          remove.mutate(m.id, {
            onSuccess: () => showToast(`${rowTitle(m)} removed`),
            onError: () => showToast('Couldn’t remove it. Try again.'),
            onSettled: () => setRemoving(null),
          });
        }}
        onClose={() => setRemoving(null)}
      />
    </View>
  );
}

/** The default method drawn as a card (2015:2573). */
function CardVisual({ method }: { method: SavedPaymentMethod }) {
  const card = method.method === 'card';
  const expiry = card && method.exp_month && method.exp_year ? `${String(method.exp_month).padStart(2, '0')}/${String(method.exp_year % 100).padStart(2, '0')}` : null;
  return (
    <View style={styles.visual} accessible accessibilityLabel={`Default: ${rowTitle(method)}`}>
      <View style={styles.visualTop}>
        <Pill label="Default" variant="lime" />
        {card && method.brand === 'Mastercard' ? (
          <Image source={MASTERCARD} style={styles.logo} contentFit="contain" accessibilityLabel="Mastercard" />
        ) : (
          <V2Text variant="body16Bold" color="textOnDark">
            {card ? (method.brand ?? 'Card').toUpperCase() : (WALLET_NAMES[method.method] ?? method.method)}
          </V2Text>
        )}
      </View>
      <V2Text variant="h3" color="textOnDark">
        {card ? `••••  ••••  ••••  ${method.last4}` : `03••  •••  ${method.last4}`}
      </V2Text>
      <View style={styles.visualBottom}>
        <View style={styles.gap}>
          <V2Text variant="body12Medium" color="mutedOnDark">
            {card ? 'Card holder' : 'Account'}
          </V2Text>
          <V2Text variant="body14Bold" color="textOnDark">
            {card ? (method.holder_name ?? 'Card holder') : 'Mobile wallet'}
          </V2Text>
        </View>
        {expiry ? (
          <View style={[styles.gap, styles.right]}>
            <V2Text variant="body12Medium" color="mutedOnDark">
              Expires
            </V2Text>
            <V2Text variant="body14Bold" color="textOnDark">
              {expiry}
            </V2Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function More({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} hitSlop={12} accessibilityRole="button" accessibilityLabel={label}>
      <V2Text variant="body16Bold" color="muted">
        ⋯
      </V2Text>
    </Pressable>
  );
}

function ChoiceList({ onPick, grey }: { onPick: (key: Choice) => void; grey?: boolean }) {
  return (
    <ListCard style={grey ? styles.greyList : undefined}>
      {CHOICES.map((c) => (
        <ListRow
          key={c.key}
          title={c.title}
          subtitle={c.subtitle}
          trailing={
            <V2Text variant="h3" color="muted" accessible={false}>
              ›
            </V2Text>
          }
          onPress={() => onPick(c.key)}
          style={styles.choice}
        />
      ))}
    </ListCard>
  );
}

/** Add JazzCash / Easypaisa (no frame; v2 sheet): the wallet's number, tokenised by the mock provider. */
function WalletSheet({ kind, onClose }: { kind: 'jazzcash' | 'easypaisa' | null; onClose: () => void }) {
  const { add } = usePaymentMethodMutations();
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const name = kind ? WALLET_NAMES[kind] : '';

  const close = () => {
    setPhone('');
    setError(null);
    onClose();
  };

  const save = async () => {
    if (!kind) return;
    const parsed = addWalletSchema.safeParse({ phone });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Enter your wallet number');
    setBusy(true);
    try {
      const token = await tokenize({ kind: kind as Exclude<PaymentMethodKey, 'card'>, phone: parsed.data.phone });
      setPhone('');
      await add.mutateAsync(token);
      showToast(`${name} added`);
      close();
    } catch {
      showToast(`Couldn’t add ${name}. Try again.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet
      visible={kind !== null}
      onRequestClose={close}
      title={`Add ${name}`}
      subtitle="The mobile number your wallet is registered to."
      footer={<Button label="Save" onPress={() => void save()} loading={busy} disabled={!phone.trim()} />}
    >
      <TextField
        label="Wallet number"
        placeholder="0300 1234567"
        value={phone}
        onChangeText={(t) => (setPhone(formatPkPhoneInput(t)), setError(null))}
        error={error}
        keyboardType="phone-pad"
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  pressed: { opacity: v2Opacity.pressed },
  content: { gap: v2Space.stack },
  gap: { gap: v2Space.lineGap },
  right: { alignItems: 'flex-end' },
  visual: { gap: P.visualGap, padding: P.visualPadding, borderRadius: P.visualRadius, backgroundColor: v2Colors.dark },
  visualTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: P.logoHeight },
  visualBottom: { flexDirection: 'row', justifyContent: 'space-between' },
  logo: { width: P.logoWidth, height: P.logoHeight },
  add: {
    alignItems: 'center',
    padding: P.addPadding,
    borderRadius: P.addRadius,
    borderWidth: P.addBorder,
    borderStyle: 'dashed',
    borderColor: P.addColor,
  },
  mainActions: { alignItems: 'center' },
  empty: {
    alignItems: 'center',
    gap: P.emptyGap,
    paddingHorizontal: P.emptyX,
    paddingVertical: P.emptyY,
    borderRadius: P.emptyRadius,
    backgroundColor: v2Colors.card,
  },
  emptyTile: { width: P.emptyTile, height: P.emptyTile, borderRadius: P.emptyTileRadius, alignItems: 'center', justifyContent: 'center', backgroundColor: v2Colors.lime },
  choice: { paddingVertical: P.choiceY },
  greyList: { backgroundColor: v2Colors.bg },
  sheetButtons: { gap: v2Space.stack },
});
