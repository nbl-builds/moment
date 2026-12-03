import { v2Booking, v2Colors, v2Opacity, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Card, DarkCard, Pill, V2Text } from '@/components/v2';
import { api } from '@/lib/api';

const B = v2Booking;

/** The dark business card at the top of Confirm booking ("Business" 1993:3599). */
export function BusinessBanner({ name, logoUrl, subtitle, rating }: { name: string; logoUrl: string | null; subtitle: string; rating: string | null }) {
  const uri = api.media.url(logoUrl);
  return (
    <DarkCard padding={B.bizPadding} style={styles.bizRow}>
      <View style={styles.bizLogo}>{uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} /> : null}</View>
      <View style={styles.flex}>
        <V2Text variant="body16Bold" color="textOnDark" numberOfLines={1}>
          {name}
        </V2Text>
        {subtitle ? (
          <V2Text variant="body12Medium" color="mutedOnDark" numberOfLines={1}>
            {subtitle}
          </V2Text>
        ) : null}
      </View>
      {rating ? <Pill label={`★ ${rating}`} variant="lime" /> : null}
    </DarkCard>
  );
}

/** Grey "Edit" / "Change" / "Add" chip in a card header (1993:3609). */
export function EditChip({ label, onPress, accessibilityLabel }: { label: string; onPress: () => void; accessibilityLabel?: string }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      style={({ pressed }) => [styles.edit, pressed && styles.pressed]}
    >
      <V2Text variant="body12Bold" color="dark">
        {label}
      </V2Text>
    </Pressable>
  );
}

/** A white card with a Bold 16 title and an optional chip ("Card/Services" 1993:3606). */
export function SectionCard({
  title,
  action,
  children,
  style,
}: {
  title: string;
  action?: { label: string; onPress: () => void; accessibilityLabel?: string };
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Card style={style}>
      <View style={styles.header}>
        <V2Text variant="body16Bold" color="dark" accessibilityRole="header" style={styles.flex}>
          {title}
        </V2Text>
        {action ? <EditChip {...action} /> : null}
      </View>
      {children}
    </Card>
  );
}

/** "Stylish haircut / 45 min ... Rs 2,500" (1993:3611). */
export function ServiceLine({ title, meta, price }: { title: string; meta?: string; price?: string }) {
  return (
    <View style={styles.line} accessible accessibilityLabel={[title, meta, price].filter(Boolean).join(', ')}>
      <View style={styles.flex}>
        <V2Text variant="body14SemiBold" color="dark">
          {title}
        </V2Text>
        {meta ? (
          <V2Text variant="body12Medium" color="muted">
            {meta}
          </V2Text>
        ) : null}
      </View>
      {price ? (
        <V2Text variant="body14Bold" color="dark">
          {price}
        </V2Text>
      ) : null}
    </View>
  );
}

/** Date / Start / Ends boxes (1993:3626), also on the Booking confirmed ticket. */
export function InfoBoxes({ items }: { items: { label: string; value: string }[] }) {
  return (
    <View style={styles.boxes}>
      {items.map((it) => (
        <View key={it.label} style={styles.box} accessible accessibilityLabel={`${it.label}: ${it.value}`}>
          <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
            {it.label}
          </V2Text>
          <V2Text variant="body14Bold" color="dark" numberOfLines={1}>
            {it.value}
          </V2Text>
        </View>
      ))}
    </View>
  );
}

/** Medium 14 muted body line inside a card ("3 adults, 1 child"). */
export function CardText({ children, color = 'muted' }: { children: ReactNode; color?: 'muted' | 'dark' }) {
  return (
    <V2Text variant="body14Medium" color={color}>
      {children}
    </V2Text>
  );
}

/** "Phone number / For updates about your booking" with "✓ Added" or a dark "Add" pill (1993:3651). */
export function NeededRow({ title, body, done, busy, onPress }: { title: string; body: string; done: boolean; busy?: boolean; onPress: () => void }) {
  return (
    <View style={styles.needed}>
      <View style={styles.flex}>
        <V2Text variant="body14SemiBold" color="dark">
          {title}
        </V2Text>
        <V2Text variant="body12Medium" color="muted">
          {body}
        </V2Text>
      </View>
      {busy ? (
        <Pill label="Adding…" variant="bg" />
      ) : (
        <Pressable onPress={onPress} hitSlop={8} accessibilityRole="button" accessibilityLabel={done ? `Change ${title.toLowerCase()}` : `Add ${title.toLowerCase()}`}>
          {({ pressed }) => <Pill label={done ? '✓ Added' : 'Add'} variant={done ? 'limeSoft' : 'dark'} style={pressed && styles.pressed} />}
        </Pressable>
      )}
    </View>
  );
}

/** A Price details line: Medium 14; the first line dark, the rest muted; Total Bold 15. */
export function PriceLine({ label, value, tone = 'muted' }: { label: string; value: string; tone?: 'muted' | 'dark' | 'total' }) {
  const variant = tone === 'total' ? 'body15Bold' : 'body14Medium';
  const color = tone === 'muted' ? 'muted' : 'dark';
  return (
    <View style={styles.priceLine} accessible accessibilityLabel={`${label}: ${value}`}>
      <V2Text variant={variant} color={color} style={styles.flex}>
        {label}
      </V2Text>
      <V2Text variant={variant} color={color}>
        {value}
      </V2Text>
    </View>
  );
}

export function PriceDivider() {
  return <View style={styles.divider} />;
}

/** The small 44 x 32 tile with the method's initials (dark with lime on cards; lime or white in the sheet). */
export function PayTile({ label, tone = 'dark' }: { label: string; tone?: 'dark' | 'lime' | 'white' }) {
  const fill = tone === 'dark' ? v2Colors.dark : tone === 'lime' ? v2Colors.lime : v2Colors.card;
  return (
    <View style={[styles.tile, { backgroundColor: fill }]} accessible={false}>
      <V2Text variant="body12Bold" color={tone === 'dark' ? 'lime' : 'dark'}>
        {label}
      </V2Text>
    </View>
  );
}

/** "Coupon applied: MOMENT10 ... Remove" (1993:3691), or the prompt to add one. */
export function CouponBanner({ text, action, onPress, tone = 'limeSoft' }: { text: string; action: string; onPress: () => void; tone?: 'limeSoft' | 'orangeSoft' | 'card' }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${text}. ${action}`}
      style={({ pressed }) => [styles.coupon, { backgroundColor: v2Colors[tone] }, pressed && styles.pressed]}
    >
      <V2Text variant="body14Bold" color="dark" style={styles.flex}>
        {text}
      </V2Text>
      <V2Text variant="body12Bold" color="dark">
        {action}
      </V2Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, gap: v2Space.lineGap },
  pressed: { opacity: v2Opacity.pressed },
  bizRow: { flexDirection: 'row', alignItems: 'center', gap: v2Space.rowGap },
  bizLogo: { width: B.bizLogo, height: B.bizLogo, borderRadius: B.bizLogoRadius, overflow: 'hidden', backgroundColor: v2Colors.darkRaised },
  header: { flexDirection: 'row', alignItems: 'center', gap: v2Space.rowGap },
  edit: { paddingHorizontal: B.editX, paddingVertical: B.editY, borderRadius: B.editRadius, backgroundColor: v2Colors.bg },
  line: { flexDirection: 'row', alignItems: 'center', gap: v2Space.cardGap },
  boxes: { flexDirection: 'row', gap: B.boxGap },
  box: { flex: 1, gap: v2Space.lineGap, paddingHorizontal: B.boxX, paddingVertical: B.boxY, borderRadius: v2Radii.tile, backgroundColor: v2Colors.bg },
  needed: { flexDirection: 'row', alignItems: 'center', gap: v2Space.rowGap },
  priceLine: { flexDirection: 'row', alignItems: 'center', gap: v2Space.rowGap },
  divider: { height: v2Sizes.divider, backgroundColor: v2Colors.mutedOnDark },
  tile: { width: v2Sizes.rowTileWidth, height: v2Sizes.rowTileHeight, borderRadius: v2Radii.tileSm, alignItems: 'center', justifyContent: 'center' },
  coupon: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.rowGap,
    paddingHorizontal: B.couponX,
    paddingVertical: B.couponY,
    borderRadius: v2Radii.banner,
  },
});
