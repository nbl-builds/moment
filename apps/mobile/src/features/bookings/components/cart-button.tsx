import { v2Bookings, v2Colors, v2Opacity, v2Radii } from '@moment/shared';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { V2Text } from '@/components/v2';

const C = v2Bookings;

/** Cart key in the Bookings header (1995:3329): 48pt white circle, orange count. */
export function CartButton({ count }: { count: number }) {
  return (
    <Pressable
      onPress={() => router.push('/cart')}
      accessibilityRole="button"
      accessibilityLabel={count ? `Cart, ${count} waiting to be paid` : 'Cart'}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Icon name="v2-cart" size={C.cartIcon} v2Color="dark" />
      {count > 0 ? (
        <View style={styles.badge}>
          <V2Text variant="body12Bold" color="dark">
            {count > 9 ? '9+' : count}
          </V2Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: C.cartButton,
    height: C.cartButton,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: v2Opacity.pressed },
  badge: {
    position: 'absolute',
    left: C.cartBadgeLeft,
    top: C.cartBadgeTop,
    minWidth: C.cartBadge,
    height: C.cartBadge,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.orange,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
