import { formatLocalDate, LIMITS, REVIEW_TAGS, reviewSchema, toLocalDate, v2Colors, v2Listing, v2Opacity, v2Radii, v2Sizes, v2Space, v2TextStyles, type ReviewTagKey } from '@moment/shared';
import { useQueryClient } from '@tanstack/react-query';
import { File } from 'expo-file-system';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { Icon } from '@/components/ui/icon';
import { BackButton, Button, EmptyState, PageTitle, TagChip, V2Text } from '@/components/v2';
import { RATING_WORDS } from '@/features/business/labels';
import { useBusiness, useReviewableBookings } from '@/features/business/queries';
import { api } from '@/lib/api';

const L = v2Listing;

type Picked = { uri: string; mimeType: string };

/** "2 Dec" (1991:3861). */
function dayMonth(iso: string) {
  const [month, day] = formatLocalDate(toLocalDate(iso), 'short').split(' ');
  return `${day} ${month}`;
}

/**
 * Write a review (App Design 2 1991:3827) for a visit to this business that
 * has no review yet: stars (required), quick tags, text and up to 6 photos
 * (optional). Photos upload to Supabase Storage on submit.
 */
export default function WriteReviewScreen() {
  /** `bookingId`: review that visit (Booking details > Write a review); else the latest one. */
  const { slug, bookingId } = useLocalSearchParams<{ slug: string; bookingId?: string }>();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const business = useBusiness(slug);
  const biz = business.data;
  const reviewable = useReviewableBookings(biz?.id);
  const visit = reviewable.data?.find((v) => v.booking_id === bookingId) ?? reviewable.data?.[0];

  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState<ReviewTagKey[]>([]);
  const [body, setBody] = useState('');
  const [photos, setPhotos] = useState<Picked[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const toggleTag = (key: ReviewTagKey) => setTags((t) => (t.includes(key) ? t.filter((k) => k !== key) : [...t, key]));

  const addFrom = async (source: 'library' | 'camera') => {
    const room = LIMITS.reviewPhotos - photos.length;
    if (room <= 0) return;
    // The library picker needs no permission (the system picker only returns what you choose).
    if (source === 'camera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
      showToast('Allow camera access in Settings');
      return;
    }
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7, allowsMultipleSelection: source === 'library', selectionLimit: room };
    const result = source === 'camera' ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    if (result.canceled) return;
    setPhotos((prev) => [...prev, ...result.assets.map((a) => ({ uri: a.uri, mimeType: a.mimeType ?? 'image/jpeg' }))].slice(0, LIMITS.reviewPhotos));
  };

  const addPhotos = () =>
    Alert.alert('Add photos', undefined, [
      // iOS can't present the picker while the alert is still closing.
      { text: 'Choose from library', onPress: () => setTimeout(() => void addFrom('library'), 400) },
      { text: 'Take a photo', onPress: () => setTimeout(() => void addFrom('camera'), 400) },
      { text: 'Cancel', style: 'cancel' },
    ]);

  const submit = async () => {
    if (!visit || !biz) return;
    if (rating === 0) {
      setError('Tap the stars to rate your visit');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const urls: string[] = [];
      for (const p of photos) {
        const bytes = await new File(p.uri).arrayBuffer();
        const extension = p.mimeType.split('/')[1]?.replace('jpeg', 'jpg') ?? 'jpg';
        urls.push(await api.reviews.uploadPhoto({ body: bytes, contentType: p.mimeType, extension }));
      }
      const form = reviewSchema.parse({ bookingId: visit.booking_id, rating, body, photos: urls, tags });
      await api.reviews.create(form);
      await queryClient.invalidateQueries({ queryKey: ['business'] });
      showToast('Thanks! Your review is live');
      router.back();
    } catch {
      setError('We couldn’t post your review. Check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const logo = api.media.url(biz?.logo_url ?? biz?.cover_url);
  const loading = business.isPending || (Boolean(biz) && reviewable.isPending);

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + v2Space.headerTop, paddingBottom: insets.bottom + v2Sizes.stickyBarSpace }]}
        keyboardShouldPersistTaps="handled"
      >
        <BackButton />
        <PageTitle title="Write a review" />

        {loading ? (
          <ActivityIndicator color={v2Colors.dark} style={styles.spinner} accessibilityLabel="Loading" />
        ) : business.isError || reviewable.isError ? (
          <EmptyState
            title="Couldn’t load this"
            body="Check your connection and try again."
            action={{ label: 'Try again', onPress: () => void Promise.all([business.refetch(), reviewable.refetch()]) }}
          />
        ) : !biz || !visit ? (
          <EmptyState
            title="Nothing to review yet"
            body={biz ? `You can review ${biz.name} after a visit you booked on Moment.` : 'Check your connection and try again.'}
            action={{ label: 'Go back', onPress: () => router.back() }}
          />
        ) : (
          <View style={styles.stack}>
            <View style={styles.bizCard}>
              <View style={styles.logo}>{logo ? <Image source={{ uri: logo }} style={StyleSheet.absoluteFill} contentFit="cover" accessible={false} /> : null}</View>
              <View style={styles.flex}>
                <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
                  {biz.name}
                </V2Text>
                <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
                  {`${visit.listing_title} · ${dayMonth(visit.starts_at)}`}
                </V2Text>
              </View>
            </View>

            <View style={styles.rateCard}>
              <V2Text variant="body16Bold" color="dark">
                How was it?
              </V2Text>
              <View
                style={styles.stars}
                accessible
                accessibilityRole="adjustable"
                accessibilityLabel="Rating"
                accessibilityValue={{ text: rating ? `${rating} of 5 stars, ${RATING_WORDS[rating]}` : 'Not rated' }}
                accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
                onAccessibilityAction={(e) => setRating((r) => Math.min(5, Math.max(1, r + (e.nativeEvent.actionName === 'increment' ? 1 : -1))))}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <Pressable key={n} onPress={() => setRating(n)} hitSlop={4} accessible={false}>
                    <Icon name={n <= rating ? 'v2-star-solid' : 'v2-star'} size={L.rateStar} v2Color={n <= rating ? 'orange' : 'mutedOnDark'} />
                  </Pressable>
                ))}
              </View>
              <V2Text variant="body14Bold" color={rating ? 'dark' : 'muted'}>
                {RATING_WORDS[rating]}
              </V2Text>
              <View style={styles.tags}>
                {REVIEW_TAGS.map((t) => (
                  <TagChip key={t.key} label={t.label} selected={tags.includes(t.key)} onPress={() => toggleTag(t.key)} tone="dark" fill="bg" accessibilityRole="checkbox" />
                ))}
              </View>
            </View>

            <View style={styles.field}>
              <V2Text variant="body14Bold" color="dark">
                Your review (optional)
              </V2Text>
              <TextInput
                value={body}
                onChangeText={setBody}
                placeholder="What did you like? What could be better?"
                placeholderTextColor={v2Colors.subtle}
                multiline
                maxLength={LIMITS.reviewBody}
                style={styles.input}
                accessibilityLabel="Your review (optional)"
              />
            </View>

            <View style={styles.field}>
              <V2Text variant="body14Bold" color="dark">
                Add photos (optional)
              </V2Text>
              <View style={styles.photos}>
                {photos.map((p, i) => (
                  <View key={p.uri}>
                    <Image source={{ uri: p.uri }} style={styles.photo} contentFit="cover" accessibilityLabel={`Photo ${i + 1}`} />
                    <Pressable
                      onPress={() => setPhotos((prev) => prev.filter((x) => x.uri !== p.uri))}
                      hitSlop={8}
                      style={styles.remove}
                      accessibilityRole="button"
                      accessibilityLabel={`Remove photo ${i + 1}`}
                    >
                      <Icon name="v2-plus-sm" size={v2Sizes.fieldIcon / 2 + 4} v2Color="dark" style={styles.cross} />
                    </Pressable>
                  </View>
                ))}
                {photos.length < LIMITS.reviewPhotos ? (
                  <Pressable onPress={addPhotos} accessibilityRole="button" accessibilityLabel="Add photos" style={({ pressed }) => [styles.photo, styles.addPhoto, pressed && styles.pressed]}>
                    <V2Text variant="h3" color="muted">
                      +
                    </V2Text>
                  </Pressable>
                ) : null}
              </View>
            </View>

            {error ? (
              <V2Text variant="body14Medium" color="orangeText" accessibilityLiveRegion="polite">
                {error}
              </V2Text>
            ) : null}
          </View>
        )}
      </ScrollView>
      {visit && biz ? (
        <View style={[styles.footer, { bottom: Math.max(insets.bottom, v2Space.stack) }]}>
          <Button label="Submit review" onPress={() => void submit()} loading={submitting} />
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  spinner: { marginTop: v2Space.titleTop },
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  content: { paddingHorizontal: v2Space.screenX },
  stack: { gap: v2Space.stack },
  flex: { flex: 1, gap: v2Space.lineGap },
  pressed: { opacity: v2Opacity.pressed },
  bizCard: { flexDirection: 'row', alignItems: 'center', gap: v2Space.rowGap, padding: L.reviewBizPadding, borderRadius: v2Radii.banner, backgroundColor: v2Colors.card },
  logo: { width: L.reviewBizLogo, height: L.reviewBizLogo, borderRadius: L.reviewBizLogoRadius, overflow: 'hidden', backgroundColor: v2Colors.bg },
  rateCard: { alignItems: 'center', gap: v2Space.stack, paddingHorizontal: v2Space.card, paddingVertical: L.ratingCardY, borderRadius: v2Radii.card, backgroundColor: v2Colors.card },
  stars: { flexDirection: 'row', gap: L.rateStarGap },
  tags: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: L.chipGap },
  field: { gap: v2Space.fieldLabel },
  input: {
    ...v2TextStyles.body14SemiBold,
    color: v2Colors.dark,
    height: L.reviewField,
    padding: v2Space.card,
    paddingTop: v2Space.card,
    borderRadius: v2Radii.field,
    backgroundColor: v2Colors.card,
    textAlignVertical: 'top',
  },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: L.photoTileGap },
  photo: { width: L.photoTile, height: L.photoTile, borderRadius: L.photoTileRadius },
  addPhoto: {
    borderWidth: v2Sizes.border,
    borderStyle: 'dashed',
    borderColor: v2Colors.mutedOnDark,
    backgroundColor: v2Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  remove: {
    position: 'absolute',
    top: -L.photoRemove / 4,
    right: -L.photoRemove / 4,
    width: L.photoRemove,
    height: L.photoRemove,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cross: { transform: [{ rotate: '45deg' }] },
  footer: { position: 'absolute', left: v2Space.screenX, right: v2Space.screenX },
});
