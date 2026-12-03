import { v2Auth, v2Colors, v2Onboarding as O, v2Sizes, v2Space } from '@moment/shared';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, V2Text } from '@/components/v2';
import { AuthLogo } from '@/features/auth/auth-parts';
import { setGuestMode } from '@/features/auth/guest-mode';
import { resetTo } from '@/features/auth/sign-in-flow';
import { ILLUSTRATIONS, OnboardingCanvas } from '@/features/onboarding/illustrations';
import { PageDots } from '@/features/onboarding/page-dots';
import { onboardingSlides, type OnboardingSlideData } from '@/features/onboarding/slides';

/**
 * Onboarding 1 to 4 (App Design 2 2005:3040 .. 2005:3285): white floating-cards
 * slides. Next moves on; "Get started" opens the email login; Skip browses as a guest.
 */
export default function OnboardingScreen() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<OnboardingSlideData>>(null);
  const [index, setIndex] = useState(0);
  const lastIndex = onboardingSlides.length - 1;
  const slide = onboardingSlides[index] ?? onboardingSlides[0];

  // Fit the 848pt Figma frame into this phone: shorter screens pull the text up and shrink the illustration.
  const fit = Math.min(1, (height - insets.top - insets.bottom) / O.frameHeight);
  const scale = Math.min(width / O.canvasWidth, fit);
  const ctaBottom = insets.bottom + O.ctaBottom;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    setIndex(Math.min(Math.max(Math.round(e.nativeEvent.contentOffset.x / width), 0), lastIndex));
  };

  const onNext = () => {
    if (index < lastIndex) listRef.current?.scrollToIndex({ index: index + 1, animated: true });
    else router.push('/sign-in-email');
  };

  const onSkip = async () => {
    await setGuestMode(true);
    resetTo('/home');
  };

  return (
    <View style={styles.screen}>
      <FlatList
        ref={listRef}
        data={onboardingSlides}
        keyExtractor={(s) => s.key}
        horizontal
        pagingEnabled
        bounces={false}
        showsHorizontalScrollIndicator={false}
        onScroll={onScroll}
        scrollEventThrottle={16}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item }) => {
          const Illustration = ILLUSTRATIONS[item.key];
          return (
            <View style={{ width, height }}>
              <View style={{ marginTop: insets.top + O.canvasTop * fit }}>
                <OnboardingCanvas scale={scale}>
                  <Illustration />
                </OnboardingCanvas>
              </View>
              <View style={[styles.text, { top: insets.top + O.textTop * fit }]}>
                <V2Text variant="h1" color="dark" align="center" accessibilityRole="header" style={styles.title}>
                  {item.title}
                </V2Text>
                <V2Text variant="body14Medium" color="muted" align="center" style={styles.body}>
                  {item.body}
                </V2Text>
              </View>
            </View>
          );
        }}
      />

      <View style={[styles.top, { top: insets.top + v2Auth.logoTop }]} pointerEvents="box-none">
        <AuthLogo />
        <Pressable onPress={() => void onSkip()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Skip and browse as a guest" style={styles.skip}>
          <V2Text variant="body14Bold" color="muted">
            Skip
          </V2Text>
        </Pressable>
      </View>

      <View style={[styles.dots, { bottom: ctaBottom + v2Sizes.button + O.dotsToCta }]} pointerEvents="none">
        <PageDots count={onboardingSlides.length} activeIndex={index} />
      </View>
      <View style={[styles.cta, { bottom: ctaBottom }]}>
        <Button label={slide.cta} shape="pill" onPress={onNext} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.card },
  text: { position: 'absolute', left: 0, right: 0, alignItems: 'center', gap: O.textGap, paddingHorizontal: v2Space.screenX },
  title: { maxWidth: O.titleWidth },
  body: { maxWidth: O.bodyWidth },
  top: { position: 'absolute', left: v2Space.screenX, right: v2Space.screenX, justifyContent: 'center' },
  skip: { position: 'absolute', right: 0, top: v2Auth.skipTop - v2Auth.logoTop },
  dots: { position: 'absolute', left: 0, right: 0 },
  cta: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
});
