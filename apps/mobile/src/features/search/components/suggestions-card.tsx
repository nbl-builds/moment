import { v2Colors, v2Opacity, v2Radii, v2Search, v2Sizes, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { V2Text } from '@/components/v2';
import { suggestionRow } from '../labels';
import type { Suggestion } from '../suggestions';

export interface SuggestionsCardProps {
  text: string;
  suggestions: Suggestion[];
  loading: boolean;
  /** Search the typed text (also the row shown when nothing matches). */
  onSearch: () => void;
  onPick: (s: Suggestion) => void;
}

/**
 * Suggestions while typing (2003:2972): a white card, radius 22, 8 padding;
 * rows with a 44pt tile or photo, Bold 15 title, Medium 12 subtitle and a soft
 * lime type pill. A category row has a dark tile with a lime search icon.
 */
export function SuggestionsCard({ text, suggestions, loading, onSearch, onPick }: SuggestionsCardProps) {
  return (
    <View style={styles.card}>
      {suggestions.map((s) => {
        if (s.kind === 'category') {
          const where = s.city ? 'near you' : 'on Moment';
          return (
            <Row
              key={`c-${s.label}`}
              onPress={() => onPick(s)}
              tile={<SearchTile />}
              title={s.label}
              subtitle={`Category · ${s.count} ${s.count === 1 ? 'place' : 'places'} ${where}`}
            />
          );
        }
        const row = suggestionRow(s.item);
        return (
          <Row
            key={s.item.id}
            onPress={() => onPick(s)}
            tile={
              <View style={[styles.photo, row.round && styles.round]}>
                {row.image ? <Image source={row.image} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
              </View>
            }
            title={row.title}
            subtitle={row.subtitle}
            pill={row.pill}
          />
        );
      })}
      {loading ? (
        <ActivityIndicator style={styles.loading} color={v2Colors.dark} />
      ) : suggestions.length === 0 ? (
        <Row onPress={onSearch} tile={<SearchTile />} title={`Search for “${text.trim()}”`} subtitle="Shops, solo pros and group trips" />
      ) : null}
    </View>
  );
}

function SearchTile() {
  return (
    <View style={[styles.photo, styles.tile]}>
      <Icon name="v2-search" size={v2Sizes.fieldIcon} v2Color="lime" />
    </View>
  );
}

function Row({ onPress, tile, title, subtitle, pill }: { onPress: () => void; tile: ReactNode; title: string; subtitle: string; pill?: string }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[title, subtitle, pill].filter(Boolean).join(', ')}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {tile}
      <View style={styles.text}>
        <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
          {title}
        </V2Text>
        <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
          {subtitle}
        </V2Text>
      </View>
      {pill ? (
        <View style={styles.pill}>
          <V2Text variant="body12Bold" color="dark">
            {pill}
          </V2Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: v2Colors.card,
    borderRadius: v2Radii.card,
    padding: v2Search.suggestPadding,
    gap: v2Search.suggestPadding,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: v2Space.rowGap, padding: v2Search.suggestPadding },
  pressed: { opacity: v2Opacity.pressed },
  photo: {
    width: v2Search.suggestPhoto,
    height: v2Search.suggestPhoto,
    borderRadius: v2Search.suggestPhotoRadius,
    overflow: 'hidden',
    backgroundColor: v2Colors.bg,
  },
  round: { borderRadius: v2Radii.round },
  tile: { backgroundColor: v2Colors.dark, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: v2Space.lineGap },
  pill: {
    paddingHorizontal: v2Search.pillX,
    paddingVertical: v2Search.pillY,
    borderRadius: v2Radii.pill,
    backgroundColor: v2Colors.limeSoft,
  },
  loading: { paddingVertical: v2Search.suggestPadding },
});
