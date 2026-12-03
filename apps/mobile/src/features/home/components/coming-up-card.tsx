import { DEFAULT_TIMEZONE, formatTime, toLocalDate, addDaysToLocalDate, formatLocalDate, v2Colors, v2Home, v2Opacity, v2Radii, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { V2Text } from '@/components/v2';

export interface ComingUpCardProps {
  photo: string | null;
  startsAt: string;
  timeZone?: string | null;
  title: string;
  /** "Glow Studio · F-7 Markaz". */
  where: string;
  onPress: () => void;
}

/** "Today · 4:00 PM", "Tomorrow · 4:00 PM", else the short date. */
export function comingUpWhen(startsAt: string, timeZone: string = DEFAULT_TIMEZONE): string {
  const day = toLocalDate(startsAt, timeZone);
  const today = toLocalDate(Date.now(), timeZone);
  const label = day === today ? 'Today' : day === addDaysToLocalDate(today, 1) ? 'Tomorrow' : formatLocalDate(day, 'short');
  return `${label} · ${formatTime(startsAt, timeZone)}`;
}

/** Coming up (1988:3910): the next booking on a dark card with a round chevron key. */
export function ComingUpCard({ photo, startsAt, timeZone, title, where, onPress }: ComingUpCardProps) {
  const when = comingUpWhen(startsAt, timeZone ?? undefined);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Coming up: ${title}, ${when}, ${where}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.photo}>{photo ? <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} /> : null}</View>
      <View style={styles.text}>
        <V2Text variant="body12Bold" color="lime" numberOfLines={1}>
          {when}
        </V2Text>
        <V2Text variant="body16Bold" color="textOnDark" numberOfLines={1}>
          {title}
        </V2Text>
        <V2Text variant="body12Medium" color="mutedOnDark" numberOfLines={1}>
          {where}
        </V2Text>
      </View>
      <View style={styles.key}>
        <V2Text variant="h3" color="textOnDark" style={styles.chevron}>
          ›
        </V2Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: v2Space.screenX,
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Home.headerToContent,
    padding: v2Home.comingPadding,
    borderRadius: v2Radii.card,
    backgroundColor: v2Colors.dark,
  },
  pressed: { opacity: v2Opacity.pressed },
  photo: {
    width: v2Home.comingPhoto,
    height: v2Home.comingPhoto,
    borderRadius: v2Home.comingPhotoRadius,
    overflow: 'hidden',
    backgroundColor: v2Colors.darkRaised,
  },
  text: { flex: 1, gap: v2Home.textGap },
  key: {
    width: v2Home.comingKey,
    height: v2Home.comingKey,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.darkRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  // The Figma glyph is a Bold 24 "›" (1988:3917); trim its line box so it centres.
  chevron: { includeFontPadding: false },
});
