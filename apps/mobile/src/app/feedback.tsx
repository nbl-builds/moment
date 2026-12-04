import { feedbackSchema, LIMITS, v2Colors, v2MenuExtras as X, v2Opacity, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { BackButton, Button, Chip, PageTitle, V2Text, v2TextStyle } from '@/components/v2';
import { useLoginSheet } from '@/features/auth/login-sheet-provider';
import { useSession } from '@/features/auth/use-session';
import { FEEDBACK_CHOICES, sendFeedback, type FeedbackChoice } from '@/features/support/api';
import { uploadFeedbackScreenshot } from '@/features/support/mock';

const RATINGS = [1, 2, 3, 4, 5] as const;

/**
 * Give us feedback (2016:2638): what it is about, a 1 to 5 rating, the message
 * and an optional screenshot (kept on the phone for now). Sends a support
 * ticket, then Feedback sent.
 */
export default function FeedbackScreen() {
  const insets = useSafeAreaInsets();
  const session = useSession();
  const { openLoginSheet } = useLoginSheet();
  const [choice, setChoice] = useState<FeedbackChoice | null>(null);
  const [rating, setRating] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const pickScreenshot = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
      const uri = result.canceled ? null : result.assets[0]?.uri;
      if (uri) setScreenshot(uri);
    } catch {
      showToast('Couldn’t open your photos');
    }
  };

  const submit = async () => {
    if (!choice) return setError('Pick what your feedback is about');
    const parsed = feedbackSchema.safeParse({ topic: 'other', message });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Tell us a bit more');
    setError(null);
    if (!session) return openLoginSheet();
    setSending(true);
    try {
      if (screenshot) await uploadFeedbackScreenshot(screenshot);
      await sendFeedback({ choice, rating, message: parsed.data.message });
      router.replace('/feedback-sent');
    } catch {
      showToast('Couldn’t send your feedback. Try again.');
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: v2Space.stack }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <BackButton />
        <PageTitle title="Give us feedback" subtitle="Tell us what’s working and what isn’t. We read every message." />
        <View style={styles.content}>
          <V2Text variant="body14Bold" color="dark" accessibilityRole="header">
            What’s it about?
          </V2Text>
          <View style={styles.chips}>
            {FEEDBACK_CHOICES.map((c) => (
              <Chip
                key={c.value}
                label={c.label}
                size="sm"
                role="checkbox"
                selected={c.value === choice}
                onPress={() => {
                  setChoice(c.value);
                  setError(null);
                }}
              />
            ))}
          </View>

          <V2Text variant="body14Bold" color="dark" accessibilityRole="header">
            How was your experience?
          </V2Text>
          <View style={styles.ratings} accessibilityRole="radiogroup">
            {RATINGS.map((r) => {
              const on = r === rating;
              return (
                <Pressable
                  key={r}
                  onPress={() => setRating(on ? null : r)}
                  accessibilityRole="radio"
                  accessibilityLabel={`${r} out of 5`}
                  accessibilityState={{ selected: on }}
                  style={({ pressed }) => [styles.rating, { backgroundColor: on ? v2Colors.dark : v2Colors.card }, pressed && styles.pressed]}
                >
                  <V2Text variant="body16Bold" color={on ? 'lime' : 'dark'}>
                    {String(r)}
                  </V2Text>
                </Pressable>
              );
            })}
          </View>

          <V2Text variant="body14Bold" color="dark" accessibilityRole="header">
            Your message
          </V2Text>
          <TextInput
            value={message}
            onChangeText={(t) => {
              setMessage(t);
              if (error && choice) setError(null);
            }}
            placeholder="What should we keep, fix or add?"
            placeholderTextColor={v2Colors.muted}
            multiline
            textAlignVertical="top"
            maxLength={LIMITS.supportBody}
            style={[v2TextStyle('body14Medium'), styles.message]}
            accessibilityLabel="Your message"
          />
          {screenshot ? (
            <View style={styles.attach}>
              <Image source={screenshot} style={styles.thumb} contentFit="cover" accessibilityLabel="Your screenshot" />
              <V2Text variant="body14Bold" color="dark" style={styles.flex}>
                Screenshot added
              </V2Text>
              <Pressable onPress={() => setScreenshot(null)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Remove screenshot">
                <V2Text variant="body12Bold" color="orangeText">
                  Remove
                </V2Text>
              </Pressable>
            </View>
          ) : (
            <Pressable onPress={() => void pickScreenshot()} accessibilityRole="button" style={({ pressed }) => [styles.attach, pressed && styles.pressed]}>
              <V2Text variant="body14Bold" color="dark">
                + Add a screenshot
              </V2Text>
            </Pressable>
          )}
          {error ? (
            <V2Text variant="body12Medium" color="orangeText" accessibilityLiveRegion="polite">
              {error}
            </V2Text>
          ) : null}
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + v2Space.titleBottom }]}>
        <Button label="Send feedback" shape="pill" fullWidth onPress={() => void submit()} loading={sending} />
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  pressed: { opacity: v2Opacity.pressed },
  flex: { flex: 1 },
  content: { gap: v2Space.stack },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: X.chipGap },
  ratings: { flexDirection: 'row', gap: X.ratingGap },
  rating: { flex: 1, height: X.rating, borderRadius: X.ratingRadius, alignItems: 'center', justifyContent: 'center' },
  message: {
    height: X.message,
    padding: X.messagePadding,
    paddingTop: X.messagePadding,
    borderRadius: X.messageRadius,
    borderWidth: X.messageBorder,
    borderColor: v2Colors.dark,
    backgroundColor: v2Colors.card,
    color: v2Colors.dark,
  },
  attach: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.rowGap,
    paddingHorizontal: X.attachX,
    paddingVertical: X.attachY,
    borderRadius: X.attachRadius,
    backgroundColor: v2Colors.card,
  },
  thumb: { width: X.attachThumb, height: X.attachThumb, borderRadius: X.codeRadius },
  footer: { paddingHorizontal: v2Space.screenX, paddingTop: v2Space.stack },
});
