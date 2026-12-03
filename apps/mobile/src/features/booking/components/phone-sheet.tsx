import { formatPkPhoneInput, phoneSignInSchema, v2Colors, v2Radii, v2Space } from '@moment/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BottomSheet, Button, TextField, V2Text } from '@/components/v2';
import { api } from '@/lib/api';

/**
 * Add a phone number ("Needed for this booking" > Add): a +92 number, then
 * the code screen confirms it (verify-code, mode phone-change). No Figma
 * frame; built from the v2 sheet and the Login phone field (2009:3958).
 */
export function PhoneSheet({ visible, onClose, title = 'Add phone number' }: { visible: boolean; onClose: () => void; title?: string }) {
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const send = async () => {
    const parsed = phoneSignInSchema.safeParse({ phone });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Enter a valid phone number');
      return;
    }
    setSending(true);
    try {
      await api.auth.changePhone(parsed.data.phone);
      onClose();
      router.push({ pathname: '/verify-code', params: { phone: parsed.data.phone, mode: 'phone-change' } });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      title={title}
      subtitle="We’ll text you a code to confirm it, and send booking updates here."
      footer={<Button label="Send code" onPress={() => void send()} loading={sending} disabled={phone.replace(/\D/g, '').length < 10} />}
    >
      <TextField
        value={phone}
        onChangeText={(t) => {
          setPhone(formatPkPhoneInput(t));
          if (error) setError(null);
        }}
        onSubmitEditing={() => void send()}
        placeholder="300 1234567"
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        autoFocus
        maxLength={11}
        error={error}
        accessibilityLabel="Phone number"
        leading={
          <View style={styles.chip} accessible accessibilityLabel="Pakistan, plus 92">
            <V2Text variant="body14Bold" color="dark">
              PK +92
            </V2Text>
          </View>
        }
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  chip: { backgroundColor: v2Colors.card, borderRadius: v2Radii.chip, paddingHorizontal: v2Space.chipX, paddingVertical: v2Space.chipY },
});
