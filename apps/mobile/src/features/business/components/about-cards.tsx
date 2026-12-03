import { v2Colors, v2Listing, v2Opacity, v2Radii, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { V2Text } from '@/components/v2';
import { api } from '@/lib/api';

// About tab (1991:3602). No map: the v2 About frame has none (Directions opens the maps app).

const L = v2Listing;

/** White card with a Bold 16 title (About 1991:3720, Team 1991:3733). */
export function InfoCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.card}>
      <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
        {title}
      </V2Text>
      {children}
    </View>
  );
}

export function InfoText({ children }: { children: string }) {
  return (
    <V2Text variant="body14Medium" color="muted">
      {children}
    </V2Text>
  );
}

/** Today in bold, then the days that differ (Hours 1991:3723). */
export function HoursCard({ rows }: { rows: { day: string; hours: string; today: boolean }[] }) {
  return (
    <View style={styles.hours} accessibilityLabel="Opening hours">
      {rows.map((r) => (
        <View key={r.day} style={styles.hoursRow}>
          <V2Text variant={r.today ? 'body14Bold' : 'body14Medium'} color={r.today ? 'dark' : 'muted'}>
            {r.day}
          </V2Text>
          <V2Text variant={r.today ? 'body14Bold' : 'body14Medium'} color={r.today ? 'dark' : 'muted'}>
            {r.hours}
          </V2Text>
        </View>
      ))}
    </View>
  );
}

/** First names and photos (Team 1991:3735). Scrolls sideways when the team is large. */
export function TeamRow({ people }: { people: { id: string; name: string; avatar: string | null }[] }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.team}>
      {people.map((p) => {
        const uri = api.media.url(p.avatar);
        return (
          <View key={p.id} style={styles.person} accessible accessibilityLabel={p.name}>
            <View style={styles.teamAvatar}>
              {uri ? (
                <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
              ) : (
                <V2Text variant="body16Bold" color="dark">
                  {p.name.charAt(0)}
                </V2Text>
              )}
            </View>
            <V2Text variant="body12Bold" color="dark" numberOfLines={1}>
              {p.name}
            </V2Text>
          </View>
        );
      })}
    </ScrollView>
  );
}

/** Address, distance and Directions (Location 1991:3748). */
export function LocationCard({ title, subtitle, onDirections }: { title: string; subtitle: string | null; onDirections: (() => void) | null }) {
  return (
    <View style={styles.location}>
      <Icon name="v2-pin-outline" size={L.topIcon} v2Color="dark" />
      <View style={styles.flex}>
        <V2Text variant="body14Bold" color="dark" numberOfLines={2}>
          {title}
        </V2Text>
        {subtitle ? (
          <V2Text variant="body12Medium" color="muted">
            {subtitle}
          </V2Text>
        ) : null}
      </View>
      {onDirections ? (
        <Pressable onPress={onDirections} accessibilityRole="link" accessibilityLabel="Directions" style={({ pressed }) => [styles.directions, pressed && styles.pressed]}>
          <V2Text variant="body12Bold" color="dark">
            Directions
          </V2Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: v2Opacity.pressed },
  card: { gap: L.infoGap, padding: v2Space.card, borderRadius: v2Radii.card, backgroundColor: v2Colors.card },
  hours: { paddingHorizontal: v2Space.card, paddingVertical: L.hoursY, borderRadius: v2Radii.card, backgroundColor: v2Colors.card },
  hoursRow: { flexDirection: 'row', justifyContent: 'space-between', gap: v2Space.rowGap, paddingVertical: L.hoursRowY },
  team: { gap: L.teamGap },
  person: { alignItems: 'center', gap: L.teamNameGap, maxWidth: L.teamAvatar + L.teamGap },
  teamAvatar: {
    width: L.teamAvatar,
    height: L.teamAvatar,
    borderRadius: L.teamAvatar / 2,
    overflow: 'hidden',
    backgroundColor: v2Colors.limeSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.rowGap,
    paddingHorizontal: v2Space.bannerX,
    paddingVertical: v2Space.bannerY,
    borderRadius: v2Radii.card,
    backgroundColor: v2Colors.card,
  },
  directions: { paddingHorizontal: L.directionsX, paddingVertical: L.directionsY, borderRadius: L.ratingRadius, backgroundColor: v2Colors.limeSoft },
});
