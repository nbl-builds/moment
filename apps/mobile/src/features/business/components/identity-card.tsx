import { v2Colors, v2Listing, v2Radii, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { Pill, V2Text, type PillVariant } from '@/components/v2';
import { api } from '@/lib/api';

const L = v2Listing;

export interface IdentityCardProps {
  name: string;
  logo: string | null;
  /** Solo pros show a round photo (1991:3939); shops a rounded square logo. */
  round: boolean;
  verified: boolean;
  subtitle: string;
  rating: string | null;
  pills: { label: string; variant: PillVariant }[];
}

/** The white card at the top of the sheet (Identity 1990:3615 / 1991:3937). */
export function IdentityCard({ name, logo, round, verified, subtitle, rating, pills }: IdentityCardProps) {
  const uri = api.media.url(logo);
  return (
    <View style={styles.card}>
      <View style={styles.top}>
        <View style={[styles.logo, { borderRadius: round ? L.logo / 2 : L.logoRadius }]}>
          {uri ? <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} /> : null}
        </View>
        <View style={styles.text}>
          <View style={styles.nameRow}>
            <V2Text variant="h4" color="dark" numberOfLines={1} style={styles.name} accessibilityRole="header">
              {name}
            </V2Text>
            {verified ? (
              <View style={styles.tick} accessible accessibilityLabel="Verified">
                <V2Text variant="body12Bold" color="dark">
                  ✓
                </V2Text>
              </View>
            ) : null}
          </View>
          {subtitle ? (
            <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
              {subtitle}
            </V2Text>
          ) : null}
        </View>
        {rating ? (
          <View style={styles.rating} accessible accessibilityLabel={`Rated ${rating}`}>
            <Icon name="v2-star-solid" size={L.ratingStar} v2Color="dark" />
            <V2Text variant="body14Bold" color="dark">
              {rating}
            </V2Text>
          </View>
        ) : null}
      </View>
      {pills.length ? (
        <View style={styles.pills}>
          {pills.map((p) => (
            <Pill key={p.label} label={p.label} variant={p.variant} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: v2Colors.card, borderRadius: v2Radii.card, padding: L.identityPadding, gap: L.identityGap },
  top: { flexDirection: 'row', alignItems: 'center', gap: L.logoGap },
  logo: { width: L.logo, height: L.logo, overflow: 'hidden', backgroundColor: v2Colors.bg },
  text: { flex: 1, gap: v2Space.lineGap },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: L.nameGap },
  name: { flexShrink: 1 },
  tick: { width: L.tick, height: L.tick, borderRadius: L.tick / 2, backgroundColor: v2Colors.lime, alignItems: 'center', justifyContent: 'center' },
  rating: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: L.ratingGap,
    paddingHorizontal: L.ratingX,
    paddingVertical: L.ratingY,
    borderRadius: L.ratingRadius,
    backgroundColor: v2Colors.limeSoft,
  },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: L.pillsGap },
});
