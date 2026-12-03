import { v2Colors, v2Listing, v2Opacity, v2Radii, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { V2Text } from '@/components/v2';
import { api } from '@/lib/api';
import { ratingText } from '@/features/discovery/labels';
import { timeAgo } from '../labels';
import type { BusinessReview } from '../queries';

const L = v2Listing;
const STARS = [5, 4, 3, 2, 1] as const;

/** Rating and bars per star (Summary 1990:3957). */
export function ReviewSummary({ rating, total, counts }: { rating: number; total: number; counts: Record<1 | 2 | 3 | 4 | 5, number> }) {
  return (
    <View style={styles.summary}>
      <View style={styles.score}>
        <V2Text variant="h2" color="dark">
          {ratingText(rating) ?? 'New'}
        </V2Text>
        <V2Text variant="body12Medium" color="muted">
          {total} review{total === 1 ? '' : 's'}
        </V2Text>
      </View>
      <View style={styles.bars}>
        {STARS.map((n) => (
          <View key={n} style={styles.barRow} accessible accessibilityLabel={`${n} stars: ${counts[n]} review${counts[n] === 1 ? '' : 's'}`}>
            <V2Text variant="body12Bold" color="dark">
              {n}
            </V2Text>
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${total ? (counts[n] / total) * 100 : 0}%` }]} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

/** "Been here? Write a review" (1990:3982). */
export function WriteReviewBanner({ onPress }: { onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel="Been here? Write a review. Help others choose" style={({ pressed }) => [styles.banner, pressed && styles.pressed]}>
      <View style={styles.flex}>
        <V2Text variant="body15Bold" color="dark">
          Been here? Write a review
        </V2Text>
        <V2Text variant="body12Medium" color="muted">
          Help others choose
        </V2Text>
      </View>
      <V2Text variant="h3" color="dark" accessible={false}>
        ›
      </V2Text>
    </Pressable>
  );
}

/** A review (Review/Sana Malik 1990:3987); photos and the business reply below the text. */
export function ReviewCard({ review, onOpenPhoto }: { review: BusinessReview; onOpenPhoto: (photos: string[], index: number) => void }) {
  const avatar = api.media.url(review.author?.avatar_url);
  const name = review.author?.display_name ?? 'Moment guest';
  const photos = review.photos ?? [];
  return (
    <View style={styles.review}>
      <View style={styles.head}>
        <View style={styles.avatar}>
          {avatar ? (
            <Image source={{ uri: avatar }} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} />
          ) : (
            <V2Text variant="body14Bold" color="dark">
              {name.charAt(0)}
            </V2Text>
          )}
        </View>
        <View style={styles.flex}>
          <V2Text variant="body14Bold" color="dark" numberOfLines={1}>
            {name}
          </V2Text>
          <V2Text variant="body12Medium" color="muted">
            {timeAgo(review.created_at)}
          </V2Text>
        </View>
        <View style={styles.stars} accessible accessibilityLabel={`${review.rating} out of 5 stars`}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Icon key={n} name={n <= review.rating ? 'v2-star-solid' : 'v2-star'} size={L.reviewStar} v2Color={n <= review.rating ? 'orange' : 'mutedOnDark'} />
          ))}
        </View>
      </View>
      {review.body ? (
        <V2Text variant="body14Medium" color="dark">
          {review.body}
        </V2Text>
      ) : null}
      {photos.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photos}>
          {photos.map((p, i) => (
            <Pressable key={p} onPress={() => onOpenPhoto(photos, i)} accessibilityRole="imagebutton" accessibilityLabel={`Review photo ${i + 1}`}>
              <Image source={{ uri: api.media.url(p) ?? undefined }} style={styles.photo} contentFit="cover" />
            </Pressable>
          ))}
        </ScrollView>
      ) : null}
      {review.business_reply ? (
        <View style={styles.reply}>
          <V2Text variant="body12Bold" color="dark">
            Reply from the business
          </V2Text>
          <V2Text variant="body14Medium" color="muted">
            {review.business_reply}
          </V2Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: v2Opacity.pressed },
  summary: { flexDirection: 'row', alignItems: 'center', gap: L.summaryGap, padding: v2Space.card, borderRadius: v2Radii.card, backgroundColor: v2Colors.card },
  score: { alignItems: 'center', gap: v2Space.lineGap },
  bars: { flex: 1, gap: L.barsGap },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: L.barLabelGap },
  track: { flex: 1, height: L.bar, borderRadius: L.barRadius, backgroundColor: v2Colors.mutedOnDark, overflow: 'hidden' },
  fill: { height: L.bar, borderRadius: L.barRadius, backgroundColor: v2Colors.dark },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.rowGap,
    paddingHorizontal: v2Space.bannerX,
    paddingVertical: v2Space.bannerY,
    borderRadius: v2Radii.banner,
    backgroundColor: v2Colors.limeSoft,
  },
  review: { gap: L.reviewGap, paddingHorizontal: v2Space.bannerX, paddingVertical: v2Space.bannerY, borderRadius: v2Radii.banner, backgroundColor: v2Colors.card },
  head: { flexDirection: 'row', alignItems: 'center', gap: L.reviewHeadGap },
  avatar: {
    width: L.reviewAvatar,
    height: L.reviewAvatar,
    borderRadius: L.reviewAvatar / 2,
    overflow: 'hidden',
    backgroundColor: v2Colors.limeSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stars: { flexDirection: 'row', gap: L.reviewStarGap },
  photos: { gap: L.reviewGap },
  photo: { width: L.reviewPhoto, height: L.reviewPhoto, borderRadius: v2Radii.tileSm },
  reply: { gap: v2Space.lineGap, padding: v2Space.optionY, borderRadius: v2Radii.tile, backgroundColor: v2Colors.bg },
});
