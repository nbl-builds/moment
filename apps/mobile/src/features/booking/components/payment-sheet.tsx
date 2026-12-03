import { formatPrice, PAYMENT_METHODS, v2Booking, v2Colors, v2Opacity, v2Radii, v2Sizes, type PaymentMethodKey } from '@moment/shared';
import { useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import type { IconName } from '@/components/ui';
import { BottomSheet, Button, RadioRow, V2Text } from '@/components/v2';
import { payKindLabel, type PayOption } from '../payment';
import { PayTile } from './confirm-parts';

/** Card uses the card glyph; the wallets are mobile-account payments (Menu > Payment methods, Wallet). */
export const PAYMENT_ICONS: Record<PaymentMethodKey, IconName> = {
  card: 'creditcard',
  jazzcash: 'mobile',
  easypaisa: 'mobile',
};

export const paymentLabel = (key: string) => PAYMENT_METHODS.find((m) => m.key === key)?.label ?? 'Card';

interface PaymentSheetProps {
  visible: boolean;
  options: PayOption[];
  /** The option in use. */
  value: string | undefined;
  total: number | null;
  onSelect: (option: PayOption) => void;
  onAddCard: () => void;
  onClose: () => void;
}

/**
 * Pay with (1994:4319): saved methods, wallets not linked yet and the Moment
 * wallet; the picked row is dark. "+ Add a card" opens Payment methods.
 * Payments are mocked (features/booking/mock.ts).
 */
export function PaymentSheet({ visible, options, value, total, onSelect, onAddCard, onClose }: PaymentSheetProps) {
  const [picked, setPicked] = useState<string | null>(null);
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setPicked(null);
  }
  const chosen = options.find((o) => o.id === (picked ?? value));

  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      title="Pay with"
      subtitle={total !== null ? `Choose how to pay ${formatPrice(total)}` : undefined}
      footer={<Button label={chosen ? `Use ${payKindLabel(chosen)}` : 'Choose a method'} disabled={!chosen} onPress={() => chosen && onSelect(chosen)} />}
    >
      {options.map((o) => (
        <RadioRow
          key={o.id}
          title={o.title}
          subtitle={o.subtitle}
          selected={o.id === chosen?.id}
          onPress={() => !o.disabled && setPicked(o.id)}
          leading={(on) => <PayTile label={o.tile} tone={on ? 'lime' : 'white'} />}
          radioSize="sm"
          style={o.disabled && styles.off}
        />
      ))}
      <Pressable onPress={onAddCard} accessibilityRole="button" style={({ pressed }) => [styles.add, pressed && styles.pressed]}>
        <V2Text variant="body14Bold" color="dark">
          + Add a card
        </V2Text>
      </Pressable>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  off: { opacity: v2Opacity.disabled },
  pressed: { opacity: v2Opacity.pressed },
  add: {
    alignItems: 'center',
    padding: v2Booking.addCardPadding,
    borderRadius: v2Radii.row,
    borderWidth: v2Sizes.border,
    borderStyle: 'dashed',
    borderColor: v2Colors.mutedOnDark,
  },
});
