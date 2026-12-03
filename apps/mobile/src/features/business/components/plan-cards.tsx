import { formatPrice, v2Colors, v2Listing, v2Opacity, v2Radii, v2Space } from '@moment/shared';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, Pill, V2Text } from '@/components/v2';
import { planPer, planPriceText, planSummary } from '../labels';
import type { MembershipPlan } from '../queries';

const L = v2Listing;

/** The first plan, on a dark card with "View membership" (Plan/Moment Love 1990:3866). */
export function FeaturedPlanCard({ plan, popular, onPress }: { plan: MembershipPlan; popular: boolean; onPress: () => void }) {
  const summary = planSummary(plan);
  return (
    <View style={styles.featured}>
      <View style={styles.featuredHead}>
        <V2Text variant="h4" color="textOnDark" style={styles.flex} numberOfLines={2}>
          {plan.name}
        </V2Text>
        {popular ? <Pill label="Most popular" variant="lime" /> : null}
      </View>
      {summary ? (
        <V2Text variant="body14Medium" color="mutedOnDark">
          {summary}
        </V2Text>
      ) : null}
      <View style={styles.price}>
        <V2Text variant="h3" color="lime">
          {formatPrice(plan.price_amount, { currency: plan.currency })}
        </V2Text>
        <V2Text variant="body14Medium" color="mutedOnDark">
          {planPer(plan.interval)}
        </V2Text>
      </View>
      <Button label="View membership" variant="lime" size="small" fullWidth onPress={onPress} style={styles.view} />
    </View>
  );
}

/** Other plans: a white row with "View" (Plan/Glow Basic 1990:3877). */
export function PlanRow({ plan, onPress }: { plan: MembershipPlan; onPress: () => void }) {
  const summary = planSummary(plan);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${plan.name}, ${planPriceText(plan)}. View`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.rowText}>
        <V2Text variant="body16Bold" color="dark" numberOfLines={1}>
          {plan.name}
        </V2Text>
        {summary ? (
          <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
            {summary}
          </V2Text>
        ) : null}
        <V2Text variant="body14Bold" color="dark">
          {planPriceText(plan)}
        </V2Text>
      </View>
      <View style={styles.viewPill}>
        <V2Text variant="body12Bold" color="dark">
          View
        </V2Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  featured: { backgroundColor: v2Colors.dark, borderRadius: v2Radii.cardLg, padding: L.planPadding, gap: L.planGap },
  featuredHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: v2Space.rowGap },
  flex: { flex: 1 },
  price: { flexDirection: 'row', alignItems: 'flex-end', gap: L.planPriceGap },
  view: { height: L.planButton, borderRadius: L.planButtonRadius },
  row: { flexDirection: 'row', alignItems: 'center', gap: v2Space.rowGap, padding: v2Space.card, borderRadius: v2Radii.card, backgroundColor: v2Colors.card },
  rowText: { flex: 1, gap: L.rowLineGap },
  viewPill: { paddingHorizontal: L.planRowViewX, paddingVertical: L.planRowViewY, borderRadius: L.planButtonRadius, backgroundColor: v2Colors.bg },
  pressed: { opacity: v2Opacity.pressed },
});
