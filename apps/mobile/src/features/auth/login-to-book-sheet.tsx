import { v2Colors, v2Opacity, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import type { IconName } from '@/components/ui/icons';
import { BottomSheet, Button, TextField, V2Text } from '@/components/v2';

/** What the guest was trying to do; it picks the sheet's title. */
export type LoginReason = 'book' | 'save' | 'join' | 'message';

const TITLES: Record<LoginReason | 'default', string> = {
  book: 'Log in to book',
  save: 'Log in to save',
  join: 'Log in to join',
  message: 'Log in to message',
  default: 'Log in or sign up',
};

export interface LoginToBookSheetProps {
  visible: boolean;
  reason?: LoginReason;
  /** Phone number to start with, national format ("300 1234567"). */
  initialPhone?: string;
  /** Called with the typed national number. Throw to show the message under the field. */
  onContinueWithPhone: (nationalNumber: string) => Promise<void>;
  onEmail: () => void;
  onApple: () => void;
  onGoogle: () => void;
  /** Swipe, overlay tap or Android back. */
  onClose: () => void;
  /** "Skip for now". */
  onSkip: () => void;
}

/**
 * v2 "Login to book" sheet (2009:3958): centred H3 title, muted note, phone
 * field with a "PK +92" chip, dark Continue pill and an Apple / Google / Email
 * row. "Skip for now" is not drawn in Figma; the plan makes the sheet skippable.
 */
export function LoginToBookSheet({ visible, reason, initialPhone = '', onContinueWithPhone, onEmail, onApple, onGoogle, onClose, onSkip }: LoginToBookSheetProps) {
  const title = TITLES[reason ?? 'default'];
  const [phone, setPhone] = useState(initialPhone);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const onContinue = async () => {
    if (sending) return;
    setSending(true);
    setError(null);
    try {
      await onContinueWithPhone(phone);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <BottomSheet visible={visible} onRequestClose={onClose} accessibilityLabel={title}>
      <View style={styles.titleBlock}>
        <V2Text variant="h3" color="dark" align="center" accessibilityRole="header">
          {title}
        </V2Text>
        <V2Text variant="body14Medium" color="muted" align="center">
          Create a free account to book, save places and plan with friends.
        </V2Text>
      </View>

      <TextField
        value={phone}
        onChangeText={(t) => {
          setPhone(t);
          if (error) setError(null);
        }}
        placeholder="300 1234567"
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        returnKeyType="done"
        onSubmitEditing={() => void onContinue()}
        accessibilityLabel="Phone number"
        error={error}
        leading={
          <View style={styles.chip} accessible accessibilityLabel="Pakistan, plus 92">
            <V2Text variant="body14Bold" color="dark">
              PK +92
            </V2Text>
          </View>
        }
      />

      <Button label="Continue" variant="dark" shape="pill" fullWidth loading={sending} onPress={() => void onContinue()} />

      <View style={styles.social}>
        <SocialButton icon="apple" label="Apple" onPress={onApple} />
        <SocialButton icon="google" label="Google" onPress={onGoogle} />
        <SocialButton icon="mail" label="Email" onPress={onEmail} />
      </View>

      <Button label="Skip for now" variant="ghost" size="small" onPress={onSkip} style={styles.skip} />
    </BottomSheet>
  );
}

/** White 52pt pill with a light grey ring, 20pt icon and Bold 14 label. */
function SocialButton({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Continue with ${label}`}
      style={({ pressed }) => [styles.socialButton, pressed && styles.pressed]}
    >
      <Icon name={icon} size={v2Sizes.fieldIcon} v2Color="dark" />
      <V2Text variant="body14Bold" color="dark">
        {label}
      </V2Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  titleBlock: { gap: v2Space.sheetGap },
  chip: {
    backgroundColor: v2Colors.card,
    borderRadius: v2Radii.chip,
    paddingHorizontal: v2Space.chipX,
    paddingVertical: v2Space.chipY,
  },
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
  pressed: { opacity: v2Opacity.pressed },
  skip: { alignSelf: 'center' },
});
