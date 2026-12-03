import { v2Colors, v2Opacity, v2Radii, v2Sizes, v2Space, withAlpha } from '@moment/shared';
import { useEffect, useState, type ReactNode } from 'react';
import { BackHandler, KeyboardAvoidingView, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { GestureDetector, useNativeGesture, usePanGesture } from 'react-native-gesture-handler';
import Animated, { Easing, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';
import { V2Text } from './text';

/** Drag further than this share of the sheet's height, or flick down fast, to close. */
const CLOSE_DISTANCE_RATIO = 0.25;
const CLOSE_VELOCITY = 1000;
const OPEN_TIMING = { duration: 300, easing: Easing.out(Easing.cubic) };
const CLOSE_TIMING = { duration: 250, easing: Easing.in(Easing.cubic) };

export interface BottomSheetProps {
  visible: boolean;
  /** Called on swipe down, a tap on the overlay or Android back. Set `visible` to false in response. */
  onRequestClose: () => void;
  /** H3 title and optional muted subtitle at the top. */
  title?: string;
  subtitle?: string;
  children: ReactNode;
  /** Pinned under the scrolling content (e.g. the sheet's primary Button). */
  footer?: ReactNode;
  accessibilityLabel?: string;
}

/**
 * v2 bottom sheet (Guests 1994:3987, Pick a day 1994:3574): white, top radius
 * 28, 44 x 5 grab handle, 12 / 20 / 34 padding, 16pt gap, over a 50% dark
 * overlay. Slides up; closes on a downward swipe, an overlay tap or Android back.
 * Tall content scrolls; dragging down from the top of the content closes it.
 */
export function BottomSheet({ visible, onRequestClose, title, subtitle, children, footer, accessibilityLabel }: BottomSheetProps) {
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);

  const translateY = useSharedValue(windowHeight);
  const sheetHeight = useSharedValue(windowHeight);
  const scrollOffset = useSharedValue(0);
  /** Pan translation at the moment the content was scrolled back to the top. */
  const dragStart = useSharedValue(0);

  // Mount as soon as it should show (state update during render, not in an effect).
  if (visible && !mounted) setMounted(true);

  useEffect(() => {
    if (visible) {
      translateY.set(withTiming(0, OPEN_TIMING));
    } else if (mounted) {
      translateY.set(
        withTiming(sheetHeight.get(), CLOSE_TIMING, (finished) => {
          if (finished) scheduleOnRN(setMounted, false);
        }),
      );
    }
  }, [visible, mounted, translateY, sheetHeight]);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onRequestClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onRequestClose]);

  const scrollGesture = useNativeGesture({});
  const panGesture = usePanGesture({
    activeOffsetY: 10,
    failOffsetX: [-20, 20],
    simultaneousWith: scrollGesture,
    onActivate: () => {
      'worklet';
      dragStart.set(0);
    },
    onUpdate: (e) => {
      'worklet';
      // While the content is scrolled, let it scroll; start moving the sheet once it reaches the top.
      if (scrollOffset.value > 0) {
        dragStart.set(e.translationY);
        return;
      }
      translateY.set(Math.max(0, e.translationY - dragStart.get()));
    },
    onDeactivate: (e) => {
      'worklet';
      if (translateY.value === 0) return;
      const shouldClose = translateY.value > sheetHeight.value * CLOSE_DISTANCE_RATIO || e.velocityY > CLOSE_VELOCITY;
      if (shouldClose) scheduleOnRN(onRequestClose);
      else translateY.set(withSpring(0, { damping: 20, stiffness: 200 }));
    },
  });

  const onScroll = useAnimatedScrollHandler((e) => {
    scrollOffset.set(e.contentOffset.y);
  });

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));
  const overlayStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateY.value, [0, sheetHeight.value], [1, 0], 'clamp'),
  }));

  if (!mounted) return null;

  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal>
      <Animated.View style={[styles.overlay, overlayStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onRequestClose} accessibilityRole="button" accessibilityLabel="Close" />
      </Animated.View>
      <KeyboardAvoidingView style={styles.fill} behavior="padding" pointerEvents="box-none">
        <View style={[styles.column, { paddingTop: insets.top + v2Space.headerTop }]} pointerEvents="box-none">
          <GestureDetector gesture={panGesture}>
            <Animated.View
              style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, v2Space.sheetBottom) }, sheetStyle]}
              onLayout={(e) => {
                sheetHeight.set(e.nativeEvent.layout.height);
              }}
              accessibilityLabel={accessibilityLabel ?? title}
            >
              <View style={styles.handle} />
              <GestureDetector gesture={scrollGesture}>
                <Animated.ScrollView
                  onScroll={onScroll}
                  scrollEventThrottle={16}
                  bounces={false}
                  overScrollMode="never"
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.content}
                >
                  {title ? (
                    <View style={styles.titleBlock}>
                      <V2Text variant="h3" color="dark">
                        {title}
                      </V2Text>
                      {subtitle ? (
                        <V2Text variant="body14Medium" color="muted">
                          {subtitle}
                        </V2Text>
                      ) : null}
                    </View>
                  ) : null}
                  {children}
                </Animated.ScrollView>
              </GestureDetector>
              {footer ? <View style={styles.footer}>{footer}</View> : null}
            </Animated.View>
          </GestureDetector>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  overlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: withAlpha(v2Colors.dark, v2Opacity.overlay),
  },
  column: { flex: 1, justifyContent: 'flex-end' },
  sheet: {
    flexShrink: 1,
    backgroundColor: v2Colors.card,
    borderTopLeftRadius: v2Radii.sheet,
    borderTopRightRadius: v2Radii.sheet,
    paddingTop: v2Space.sheetTop,
    overflow: 'hidden',
  },
  handle: {
    alignSelf: 'center',
    width: v2Sizes.handleWidth,
    height: v2Sizes.handleHeight,
    borderRadius: v2Radii.handle,
    backgroundColor: v2Colors.mutedOnDark,
    marginBottom: v2Space.sheetGap,
  },
  content: { paddingHorizontal: v2Space.sheetX, gap: v2Space.sheetGap },
  titleBlock: { gap: v2Space.titleSubtitle },
  footer: { paddingHorizontal: v2Space.sheetX, paddingTop: v2Space.sheetGap },
});
