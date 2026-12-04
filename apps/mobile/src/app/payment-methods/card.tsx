import { addCardSchema, cardBrand, v2Colors, v2PaymentMethods as P, v2Space } from '@moment/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { Icon } from '@/components/ui';
import { BackButton, Button, PageTitle, TextField, Toggle, V2Text } from '@/components/v2';
import { tokenize } from '@/features/payment-methods/mock';
import { usePaymentMethodMutations, usePaymentMethods } from '@/features/payment-methods/queries';

type Errors = Partial<Record<'holderName' | 'number' | 'expiry' | 'cvc', string>>;

/** "4242 4242 4242 4242" while typing. */
const groupCard = (v: string) => v.replace(/\D/g, '').slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ');
/** "08/28" while typing. */
const formatExpiry = (v: string) => {
  const d = v.replace(/\D/g, '').slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
};
/** The preview's number: typed digits, then zeros, in groups of four. */
const previewNumber = (typed: string) => {
  const digits = typed.replace(/\D/g, '').padEnd(16, '0').slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, '$1  ');
};

/**
 * Add a card (2015:2675): preview, number, expiry, CVV, name, "Make this my
 * default", Save card. Mocked: the number goes to `tokenize` and is cleared
 * straight after; only the token and display details are saved.
 */
export default function AddCardScreen() {
  const insets = useSafeAreaInsets();
  const saved = usePaymentMethods();
  const { add, setDefault } = usePaymentMethodMutations();
  const [number, setNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [holderName, setHolderName] = useState('');
  const [makeDefault, setMakeDefault] = useState(true);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const brand = number.replace(/\D/g, '').length >= 2 ? cardBrand(number.replace(/\D/g, '')) : null;
  const clear = (key: keyof Errors) => errors[key] && setErrors((e) => ({ ...e, [key]: undefined }));

  const save = async () => {
    const parsed = addCardSchema.safeParse({ holderName, number, expiry, cvc });
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      const token = await tokenize({ kind: 'card', ...parsed.data });
      setNumber('');
      setCvc('');
      const created = await add.mutateAsync(token);
      // The first method is the default anyway; otherwise follow the switch.
      const id = (created as { id?: string } | null)?.id;
      if (makeDefault && id && (saved.data?.length ?? 0) > 0) await setDefault.mutateAsync(id);
      showToast(`${token.brand ?? 'Card'} ending ${token.last4} added`);
      router.back();
    } catch {
      showToast('Couldn’t add your card. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: v2Space.stack }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <BackButton />
        <PageTitle title="Add a card" />
        <View style={styles.content}>
          <View style={styles.preview} accessible={false}>
            <V2Text variant="body14Bold" color="mutedOnDark">
              {brand ?? 'Card'}
            </V2Text>
            <V2Text variant="h3" color="mutedOnDark" numberOfLines={1} adjustsFontSizeToFit>
              {previewNumber(number)}
            </V2Text>
          </View>
          <TextField
            label="Card number"
            fill="card"
            value={number}
            onChangeText={(t) => (setNumber(groupCard(t)), clear('number'))}
            error={errors.number}
            placeholder="0000 0000 0000 0000"
            keyboardType="number-pad"
            autoComplete="cc-number"
            textContentType="creditCardNumber"
          />
          <View style={styles.pair}>
            <TextField
              label="Expiry"
              fill="card"
              value={expiry}
              onChangeText={(t) => (setExpiry(formatExpiry(t)), clear('expiry'))}
              error={errors.expiry}
              placeholder="MM / YY"
              keyboardType="number-pad"
              autoComplete="cc-exp"
              style={styles.flex}
            />
            <TextField
              label="CVV"
              fill="card"
              value={cvc}
              onChangeText={(t) => (setCvc(t.replace(/\D/g, '').slice(0, 4)), clear('cvc'))}
              error={errors.cvc}
              placeholder="123"
              keyboardType="number-pad"
              autoComplete="cc-csc"
              secureTextEntry
              style={styles.flex}
            />
          </View>
          <TextField
            label="Name on card"
            fill="card"
            value={holderName}
            onChangeText={(t) => (setHolderName(t), clear('holderName'))}
            error={errors.holderName}
            placeholder="As it appears on the card"
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
          />
          <View style={styles.toggleRow}>
            <Toggle value={makeDefault} onChange={setMakeDefault} accessibilityLabel="Make this my default" size="sm" />
            <V2Text variant="body14Bold" color="dark">
              Make this my default
            </V2Text>
          </View>
          <View style={styles.lock}>
            <Icon name="v2-lock" size={P.lockIcon} v2Color="muted" />
            <V2Text variant="body12Medium" color="muted" style={styles.flex}>
              Card details are encrypted. Moment never stores your CVV.
            </V2Text>
          </View>
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + v2Space.titleBottom }]}>
        <Button label="Save card" shape="pill" fullWidth onPress={() => void save()} loading={busy} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  flex: { flex: 1 },
  content: { gap: v2Space.stack },
  preview: { gap: P.visualGap, padding: P.visualPadding, borderRadius: P.visualRadius, backgroundColor: v2Colors.darkRaised },
  pair: { flexDirection: 'row', gap: v2Space.stack, alignItems: 'flex-start' },
  toggleRow: { flexDirection: 'row', alignItems: 'center', gap: P.toggleGap },
  lock: { flexDirection: 'row', alignItems: 'center', gap: P.lockGap },
  footer: { paddingHorizontal: v2Space.screenX, paddingTop: v2Space.stack },
});
