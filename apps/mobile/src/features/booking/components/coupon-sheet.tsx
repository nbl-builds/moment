import { formatPrice, v2Booking, v2Colors, v2Opacity, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { BottomSheet, Button, V2Text, v2TextStyle } from '@/components/v2';
import { usePublicCoupons, type PublicCoupon } from '../queries';

const B = v2Booking;

/** What the server said about the applied code (from the quote). */
export type CouponStatus = { kind: 'none' } | { kind: 'checking' } | { kind: 'applied'; saving: number } | { kind: 'invalid'; reason: string };

interface CouponSheetProps {
  visible: boolean;
  businessId: string;
  /** The applied code. */
  value: string | null;
  status: CouponStatus;
  onApply: (code: string | null) => void;
  onClose: () => void;
}

/**
 * Add a coupon (1994:4495): type a code and Apply, or Use one of the
 * business's public coupons. The saving comes from the server quote.
 */
export function CouponSheet({ visible, businessId, value, status, onApply, onClose }: CouponSheetProps) {
  const coupons = usePublicCoupons(visible ? businessId : undefined);
  const [typed, setTyped] = useState(value ?? '');
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setTyped(value ?? '');
  }
  const code = typed.trim().toUpperCase();
  const others = (coupons.data ?? []).filter((c) => c.code !== value);

  return (
    <BottomSheet visible={visible} onRequestClose={onClose} title="Add a coupon" footer={<Button label="Done" onPress={onClose} />}>
      <View style={styles.field}>
        <TextInput
          value={typed}
          onChangeText={setTyped}
          placeholder="Enter a code"
          placeholderTextColor={v2Colors.subtle}
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="done"
          onSubmitEditing={() => code && onApply(code)}
          style={styles.input}
          accessibilityLabel="Coupon code"
        />
        <Pressable
          onPress={() => code && onApply(code)}
          disabled={!code}
          accessibilityRole="button"
          accessibilityLabel="Apply coupon"
          style={({ pressed }) => [styles.apply, !code && styles.off, pressed && styles.pressed]}
        >
          <V2Text variant="body14Bold" color="lime">
            Apply
          </V2Text>
        </Pressable>
      </View>

      {value && status.kind !== 'none' ? (
        <View
          style={[styles.result, { backgroundColor: status.kind === 'invalid' ? v2Colors.orangeSoft : v2Colors.limeSoft }]}
          accessibilityLiveRegion="polite"
        >
          <V2Text variant="body14Bold" color="dark">
            {status.kind === 'checking'
              ? `Checking ${value}…`
              : status.kind === 'applied'
                ? `✓ You save ${formatPrice(status.saving)}`
                : status.reason}
          </V2Text>
        </View>
      ) : null}

      <V2Text variant="body14Bold" color="muted" accessibilityRole="header">
        Available for you
      </V2Text>
      {coupons.isPending ? (
        <ActivityIndicator color={v2Colors.dark} />
      ) : coupons.isError ? (
        <V2Text variant="body14Medium" color="orangeText">
          Couldn’t load coupons. You can still type a code.
        </V2Text>
      ) : others.length === 0 ? (
        <V2Text variant="body14Medium" color="muted">
          No other coupons for this place right now.
        </V2Text>
      ) : (
        others.map((c) => (
          <View key={c.id} style={styles.coupon}>
            <View style={styles.flex}>
              <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
                {c.code}
              </V2Text>
              <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
                {couponSummary(c)}
              </V2Text>
            </View>
            <Pressable
              onPress={() => {
                setTyped(c.code);
                onApply(c.code);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Use ${c.code}, ${couponSummary(c)}`}
              style={({ pressed }) => [styles.use, pressed && styles.pressed]}
            >
              <V2Text variant="body12Bold" color="dark">
                Use
              </V2Text>
            </Pressable>
          </View>
        ))
      )}
    </BottomSheet>
  );
}

/** "20% off", "Rs 500 off on Rs 2,000+", with the coupon's title when it has one. */
function couponSummary(c: PublicCoupon) {
  const off = c.discount_type === 'percent' ? `${c.discount_value}% off` : `${formatPrice(c.discount_value)} off`;
  const rule = c.min_subtotal_amount ? `${off} on ${formatPrice(c.min_subtotal_amount)}+` : off;
  return c.title && c.title.toUpperCase() !== c.code ? `${c.title} · ${rule}` : rule;
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: v2Space.lineGap },
  off: { opacity: v2Opacity.disabled },
  pressed: { opacity: v2Opacity.pressed },
  field: {
    height: v2Sizes.field,
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.cardGap,
    paddingLeft: B.couponFieldLeft,
    paddingRight: B.couponFieldRight,
    borderRadius: v2Radii.field,
    backgroundColor: v2Colors.bg,
  },
  input: { ...v2TextStyle('body16Bold'), flex: 1, color: v2Colors.dark, padding: 0 },
  apply: { paddingHorizontal: B.applyX, paddingVertical: B.applyY, borderRadius: B.applyRadius, backgroundColor: v2Colors.dark },
  result: { paddingHorizontal: v2Space.optionX, paddingVertical: B.boxY, borderRadius: v2Radii.tile },
  coupon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.rowGap,
    paddingHorizontal: v2Space.optionX,
    paddingVertical: v2Space.optionY,
    borderRadius: v2Radii.row,
    borderWidth: v2Sizes.border,
    borderStyle: 'dashed',
    borderColor: v2Colors.lime,
  },
  use: { paddingHorizontal: B.useX, paddingVertical: B.useY, borderRadius: B.editRadius, backgroundColor: v2Colors.bg },
});
