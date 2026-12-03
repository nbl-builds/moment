import { formatPrice, PAYMENT_METHODS, v2Colors, v2Listing, v2Opacity, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, Button, EmptyState, Pill, V2Text } from '@/components/v2';
import { useGuestGate } from '@/features/auth/guest-gate';
import { planIncluded, planPer } from '@/features/business/labels';
import { useBusinessServices } from '@/features/business/queries';
import { Skeleton } from '@/features/home/components/skeleton';
import { usePaymentMethods } from '@/features/payment-methods/queries';
import { api } from '@/lib/api';

const L = v2Listing;

type PayOption = { key: string; method: string; label: string };

/** "Mastercard ···· 6497" (1991:3817). */
const savedLabel = (m: { method: string; brand: string | null; last4: string }) =>
  `${m.method === 'card' ? (m.brand ?? 'Card') : (PAYMENT_METHODS.find((p) => p.key === m.method)?.label ?? m.method)} ···· ${m.last4}`;

/**
 * Membership details (App Design 2 1991:3758): the plan on a dark card,
 * what's included, how to pay and Join. Payments are mocked: Join opens the
 * checkout with the plan and the chosen method.
 */
export default function MembershipDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { requireAccount, signedIn } = useGuestGate();
  const plan = useQuery({ queryKey: ['membership-plan', id], queryFn: () => api.catalog.getMembershipPlan(id), enabled: Boolean(id) });
  const p = plan.data;
  const services = useBusinessServices(p?.business_id ?? undefined);
  const methods = usePaymentMethods();
  const [picked, setPicked] = useState<string | null>(null);

  // Saved methods first (default on top), then the wallets not saved yet.
  const saved = [...(methods.data ?? [])].sort((a, b) => Number(b.is_default) - Number(a.is_default));
  const options: PayOption[] = [
    ...saved.map((m) => ({ key: m.id, method: m.method, label: savedLabel(m) })),
    ...PAYMENT_METHODS.filter((m) => !saved.some((s) => s.method === m.key)).map((m) => ({ key: m.key, method: m.key, label: m.label })),
  ];
  const chosen = options.find((o) => o.key === picked) ?? options[0];

  /** A photo for each included item: the business's service with that name, if any. */
  const photoFor = (title: string) => {
    const t = title.toLowerCase();
    const match = (services.data ?? []).find((s) => s.title.toLowerCase().includes(t) || t.includes(s.title.toLowerCase()));
    return match?.media[0]?.url ?? null;
  };

  const join = () =>
    p &&
    requireAccount('book', () =>
      router.push({ pathname: '/booking/new', params: { businessId: p.business_id ?? '', planId: p.id, method: chosen?.method ?? 'card', methodId: chosen?.key ?? '' } }),
    );

  const per = p ? (p.interval === 'one_time' ? 'one time' : `${planPer(p.interval)} · cancel anytime`) : '';
  const logo = api.media.url(p?.business?.logo_url);

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={[styles.content, { paddingTop: insets.top + v2Space.headerTop, paddingBottom: insets.bottom + v2Sizes.stickyBarSpace }]}>
        <BackButton />
        {plan.isPending ? (
          <View style={styles.body}>
            <Skeleton width="100%" height={150} radius={v2Radii.cardLg} />
            <Skeleton width="100%" height={220} radius={v2Radii.card} />
          </View>
        ) : plan.isError || !p ? (
          <EmptyState
            title="Couldn’t load this membership"
            body="It may have ended, or your connection dropped."
            action={{ label: 'Try again', onPress: () => void plan.refetch() }}
            style={styles.body}
          />
        ) : (
          <View style={styles.body}>
            <View style={styles.plan}>
              {p.business ? (
                <View style={styles.bizRow}>
                  <View style={styles.bizLogo}>{logo ? <Image source={{ uri: logo }} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} /> : null}</View>
                  <V2Text variant="body14Medium" color="mutedOnDark" numberOfLines={1}>
                    {p.business.name}
                  </V2Text>
                </View>
              ) : null}
              <V2Text variant="h2" color="textOnDark" accessibilityRole="header">
                {p.name}
              </V2Text>
              <View style={styles.price}>
                <V2Text variant="h3" color="lime">
                  {formatPrice(p.price_amount, { currency: p.currency })}
                </V2Text>
                <V2Text variant="body14Medium" color="mutedOnDark">
                  {per}
                </V2Text>
              </View>
            </View>

            <View style={styles.card}>
              <View style={styles.cardRow}>
                <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
                  What’s included
                </V2Text>
              </View>
              {planIncluded(p).map((item) => {
                const uri = api.media.url(photoFor(item.title));
                return (
                  <View key={item.title} style={styles.cardRow}>
                    <View style={styles.itemPhoto}>{uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} /> : null}</View>
                    <V2Text variant="body14Bold" color="dark" style={styles.flex}>
                      {item.title}
                    </V2Text>
                    <Pill label={item.amount} variant="limeSoft" />
                  </View>
                );
              })}
              {p.description ? (
                <View style={styles.cardRow}>
                  <V2Text variant="body14Medium" color="muted">
                    {p.description}
                  </V2Text>
                </View>
              ) : null}
            </View>

            <View style={styles.card} accessibilityRole="radiogroup">
              <View style={styles.cardRow}>
                <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
                  Pay with
                </V2Text>
              </View>
              {options.map((o) => {
                const on = o.key === chosen?.key;
                return (
                  <Pressable
                    key={o.key}
                    onPress={() => setPicked(o.key)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={o.label}
                    style={({ pressed }) => [styles.cardRow, pressed && styles.pressed]}
                  >
                    <V2Text variant="body14SemiBold" color="dark" style={styles.flex}>
                      {o.label}
                    </V2Text>
                    <View style={[styles.radio, on ? styles.radioOn : styles.radioOff]}>{on ? <View style={styles.dot} /> : null}</View>
                  </Pressable>
                );
              })}
            </View>
            {!signedIn ? (
              <V2Text variant="body12Medium" color="muted">
                Log in to use a saved card or wallet.
              </V2Text>
            ) : null}
            <V2Text variant="body12Medium" color="muted">
              {p.interval === 'one_time'
                ? 'By joining you agree to the membership terms. Sessions can’t be carried over or refunded once used.'
                : `By joining you agree to the membership terms. Renews every ${p.interval} until you cancel.`}
            </V2Text>
          </View>
        )}
      </ScrollView>
      {p ? (
        <View style={[styles.footer, { bottom: Math.max(insets.bottom, v2Space.stack) }]}>
          <Button label={`Join for ${formatPrice(p.price_amount, { currency: p.currency })}${p.interval === 'one_time' ? '' : ` ${planPer(p.interval)}`}`} onPress={join} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  content: { paddingHorizontal: v2Space.screenX },
  body: { marginTop: L.pageTop, gap: v2Space.stack },
  flex: { flex: 1 },
  pressed: { opacity: v2Opacity.pressed },
  plan: { backgroundColor: v2Colors.dark, borderRadius: v2Radii.cardLg, paddingHorizontal: L.planPadding, paddingVertical: L.detailsPlanY, gap: v2Space.cardGap },
  bizRow: { flexDirection: 'row', alignItems: 'center', gap: L.detailsLogoGap },
  bizLogo: { width: L.detailsLogo, height: L.detailsLogo, borderRadius: L.detailsLogoRadius, overflow: 'hidden', backgroundColor: v2Colors.darkRaised },
  price: { flexDirection: 'row', alignItems: 'flex-end', gap: L.planPriceGap, flexWrap: 'wrap' },
  card: { backgroundColor: v2Colors.card, borderRadius: v2Radii.card, paddingHorizontal: v2Space.card, paddingVertical: L.hoursY },
  cardRow: { flexDirection: 'row', alignItems: 'center', gap: v2Space.rowGap, paddingVertical: L.hoursRowY },
  itemPhoto: { width: L.includedPhoto, height: L.includedPhoto, borderRadius: L.includedPhotoRadius, overflow: 'hidden', backgroundColor: v2Colors.bg },
  radio: { width: L.radio, height: L.radio, borderRadius: v2Radii.round, alignItems: 'center', justifyContent: 'center' },
  radioOn: { backgroundColor: v2Colors.dark },
  radioOff: { borderWidth: v2Sizes.border, borderColor: v2Colors.subtle, backgroundColor: v2Colors.card },
  dot: { width: L.radioDot, height: L.radioDot, borderRadius: v2Radii.round, backgroundColor: v2Colors.lime },
  footer: { position: 'absolute', left: v2Space.screenX, right: v2Space.screenX },
});
