import { v2Auth, v2Colors, v2Radii, v2Shadows, v2Sizes, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/ui/icon';
import type { IconName } from '@/components/ui/icons';
import { BackButton, V2Text } from '@/components/v2';

// Shared pieces of the v2 onboarding and auth screens (App Design 2
// "Sign in and sign up" 2008:2992): white background, grey back button,
// H2 title with a muted line, 16pt form column, primary button 32pt above the bottom.

const LOGO_MARK = require('../../../assets/v2/logo-mark.svg');

/** "Moment" logo row: mark, Bold 16 wordmark and a lime dot (2008:3090). */
export function AuthLogo({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.logo, style]} accessible accessibilityRole="image" accessibilityLabel="Moment">
      <Image source={LOGO_MARK} style={styles.logoMark} contentFit="contain" />
      <V2Text variant="body16Bold" color="dark">
        Moment
      </V2Text>
      <View style={styles.logoDot} />
    </View>
  );
}

export interface AuthScreenProps {
  /** H2 title under the back button. Omit for screens that draw their own header. */
  title?: string;
  subtitle?: ReactNode;
  /** Back button at the top left (default true). */
  back?: boolean;
  onBack?: () => void;
  /** The form column (16pt gap). */
  children: ReactNode;
  /** Pinned under the scrolling content: the primary button. */
  footer?: ReactNode;
  /** Gap of the form column (the code screen uses 20). */
  gap?: number;
}

/** White auth screen: back button at y52, title at y112, form column, button 32 above the bottom. */
export function AuthScreen({ title, subtitle, back = true, onBack, children, footer, gap = v2Auth.gap }: AuthScreenProps) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={styles.fill}
        contentContainerStyle={[styles.content, { paddingTop: insets.top + v2Space.headerTop }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {back ? <BackButton fill="bg" onPress={onBack} /> : null}
        <View style={[styles.column, { gap }, back && styles.belowBack]}>
          {title ? (
            <View style={styles.titleBlock}>
              <V2Text variant="h2" color="dark" accessibilityRole="header">
                {title}
              </V2Text>
              {typeof subtitle === 'string' ? (
                <V2Text variant="body14Medium" color="muted">
                  {subtitle}
                </V2Text>
              ) : (
                subtitle
              )}
            </View>
          ) : null}
          {children}
        </View>
      </ScrollView>
      {footer ? <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, v2Auth.bottom) }]}>{footer}</View> : null}
    </KeyboardAvoidingView>
  );
}

/** Divider row: hairlines either side of a muted "or" (2008:3115). */
export function OrDivider() {
  return (
    <View style={styles.divider} accessible={false}>
      <View style={styles.hairline} />
      <V2Text variant="body12Medium" color="muted">
        or
      </V2Text>
      <View style={styles.hairline} />
    </View>
  );
}

export interface SocialProvider {
  key: string;
  icon: IconName;
  label: string;
  onPress: () => void;
}

/** Row of equal white 52pt pill buttons with a light grey ring (2008:3119, Login to book 2009:3958). */
export function SocialRow({ providers }: { providers: SocialProvider[] }) {
  return (
    <View style={styles.social}>
      {providers.map((p) => (
        <Pressable
          key={p.key}
          onPress={p.onPress}
          accessibilityRole="button"
          accessibilityLabel={`Continue with ${p.label}`}
          style={({ pressed }) => [styles.socialButton, pressed && styles.pressed]}
        >
          <Icon name={p.icon} size={v2Sizes.fieldIcon} v2Color="dark" />
          <V2Text variant="body14Bold" color="dark">
            {p.label}
          </V2Text>
        </Pressable>
      ))}
    </View>
  );
}

/** Muted 12pt legal line ("By continuing you agree to ..."). */
export function LegalNote({ children, align = 'center' }: { children: ReactNode; align?: 'center' | 'left' }) {
  return (
    <V2Text variant="body12Medium" color="muted" align={align}>
      {children}
    </V2Text>
  );
}

/** Lime 120pt rounded square with a 56pt icon and a soft shadow (Reset link sent 2009:3466, Face ID 2009:3336). */
export function HeroBadge({ icon }: { icon: IconName }) {
  return (
    <View style={styles.badge} accessible={false}>
      <Icon name={icon} size={v2Auth.badgeIcon} v2Color="dark" />
    </View>
  );
}

/** "Didn't get it? Send again" style line: muted text and a bold link. */
export function InlineLink({
  text,
  link,
  onPress,
  disabled,
  align = 'center',
}: {
  text: string;
  link: string;
  onPress: () => void;
  disabled?: boolean;
  align?: 'center' | 'left';
}) {
  return (
    <View style={[styles.inline, align === 'left' && styles.inlineLeft]}>
      <V2Text variant="body14Medium" color="muted">
        {text}
      </V2Text>
      <Pressable onPress={onPress} disabled={disabled} hitSlop={10} accessibilityRole="button" accessibilityState={{ disabled }}>
        <V2Text variant="body14Bold" color={disabled ? 'muted' : 'dark'}>
          {link}
        </V2Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.card },
  fill: { flex: 1 },
  content: { paddingHorizontal: v2Space.screenX, paddingBottom: v2Space.screenX },
  column: {},
  belowBack: { marginTop: v2Auth.titleTop },
  titleBlock: { gap: v2Auth.titleGap },
  footer: { paddingHorizontal: v2Space.screenX, paddingTop: v2Space.barY },
  logo: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', gap: v2Auth.logoGap },
  logoMark: { width: v2Auth.logoMarkWidth, height: v2Auth.logoMarkHeight },
  logoDot: { width: v2Auth.logoDot, height: v2Auth.logoDot, borderRadius: v2Radii.round, backgroundColor: v2Colors.lime },
  divider: { flexDirection: 'row', alignItems: 'center', gap: v2Auth.dividerGap },
  hairline: { flex: 1, height: v2Sizes.divider, backgroundColor: v2Colors.mutedOnDark },
  social: { flexDirection: 'row', gap: v2Space.socialGap },
  socialButton: {
    flex: 1,
    height: v2Sizes.buttonCompact,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: v2Space.socialIconGap,
    borderRadius: v2Sizes.buttonCompact / 2,
    borderWidth: v2Sizes.divider,
    borderColor: v2Colors.socialBorder,
    backgroundColor: v2Colors.card,
  },
  pressed: { opacity: 0.85 },
  badge: {
    width: v2Auth.badge,
    height: v2Auth.badge,
    borderRadius: v2Auth.badgeRadius,
    backgroundColor: v2Colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    ...v2Shadows.float,
  },
  inline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: v2Auth.inlineGap, flexWrap: 'wrap' },
  inlineLeft: { justifyContent: 'flex-start' },
});
