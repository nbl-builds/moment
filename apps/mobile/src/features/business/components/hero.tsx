import { v2Colors, v2Listing, withAlpha } from '@moment/shared';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { api } from '@/lib/api';

const L = v2Listing;

export interface HeroProps {
  photos: string[];
  width: number;
  /** Includes the status bar. */
  height: number;
  label: string;
  onOpen: (index: number) => void;
}

/**
 * Business details hero (1990:3574): photos to swipe, a dark scrim at the top
 * (for the status bar and buttons) and page dots above the sheet.
 */
export function Hero({ photos, width, height, label, onOpen }: HeroProps) {
  const [page, setPage] = useState(0);
  return (
    <View style={{ height }}>
      {photos.length ? (
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
          accessibilityLabel={label}
        >
          {photos.map((p, i) => (
            <Pressable key={`${i}-${p}`} onPress={() => onOpen(i)} accessibilityRole="imagebutton" accessibilityLabel={`Photo ${i + 1} of ${photos.length}`}>
              <Image source={{ uri: api.media.url(p) ?? undefined }} style={{ width, height }} contentFit="cover" transition={150} />
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.empty]} />
      )}
      <LinearGradient
        pointerEvents="none"
        colors={L.heroScrim.alphas.map((a) => withAlpha(v2Colors.dark, a)) as [string, string, string]}
        locations={[...L.heroScrim.locations]}
        style={StyleSheet.absoluteFill}
      />
      {photos.length > 1 ? (
        <View style={styles.dots} pointerEvents="none">
          {photos.map((p, i) => (
            <View key={`${i}-${p}`} style={[styles.dot, i === page && styles.dotActive]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { backgroundColor: v2Colors.mutedOnDark },
  dots: { position: 'absolute', bottom: L.dotsBottom, alignSelf: 'center', flexDirection: 'row', gap: L.dotGap },
  dot: { width: L.dot, height: L.dot, borderRadius: L.dot / 2, backgroundColor: withAlpha(v2Colors.card, L.dotIdleAlpha) },
  dotActive: { width: L.dotActive, backgroundColor: v2Colors.card },
});
