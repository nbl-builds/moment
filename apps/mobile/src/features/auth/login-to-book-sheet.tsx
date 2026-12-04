import { v2Space } from '@moment/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BottomSheet, Button, TextField, V2Text } from '@/components/v2';
import { SocialRow, type SocialProvider } from './auth-parts';

/** What the guest was trying to do; it picks the sheet's title. */
export type LoginReason = 'book' | 'save' | 'join' | 'message' | 'quiz';

const TITLES: Record<LoginReason | 'default', string> = {
  book: 'Log in to book',
  save: 'Log in to save',
  join: 'Log in to join',
  message: 'Log in to message',
  quiz: 'Log in to see your type',
  default: 'Log in or sign up',
};

export interface LoginToBookSheetProps {
  visible: boolean;
  reason?: LoginReason;
  /** Email to start with. */
  initialEmail?: string;
  /** Called with the typed email. Throw to show the message under the field. */
  onContinueWithEmail: (email: string) => Promise<void>;
  /** Phone sign-in, only with the phone flag; otherwise the row shows Facebook (as on Login email 2008:3065). */
  onPhone?: () => void;
  onApple: () => void;
  onGoogle: () => void;
  onFacebook: () => void;
  /** Swipe, overlay tap or Android back. */
  onClose: () => void;
  /** "Skip for now". */
  onSkip: () => void;
}

/**
 * v2 "Login to book" sheet (2009:3958): centred H3 title, muted note, field,
 * dark Continue pill and a social row. Email first (Phase 3): the Figma phone
 * field is the email field, and the row's third button is Facebook (Phone with
 * the phone flag). "Skip for now" is not drawn in Figma; the plan makes the sheet skippable.
 */
export function LoginToBookSheet({
  visible,
  reason,
  initialEmail = '',
  onContinueWithEmail,
  onPhone,
  onApple,
  onGoogle,
  onFacebook,
  onClose,
  onSkip,
}: LoginToBookSheetProps) {
  const title = TITLES[reason ?? 'default'];
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const onContinue = async () => {
    if (sending) return;
    setSending(true);
    setError(null);
    try {
      await onContinueWithEmail(email);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setSending(false);
    }
  };

  const providers: SocialProvider[] = [
    { key: 'apple', icon: 'v2-apple', label: 'Apple', onPress: onApple },
    { key: 'google', icon: 'v2-google', label: 'Google', onPress: onGoogle },
    onPhone ? { key: 'phone', icon: 'mobile', label: 'Phone', onPress: onPhone } : { key: 'facebook', icon: 'v2-facebook', label: 'Facebook', onPress: onFacebook },
  ];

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
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          if (error) setError(null);
        }}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="go"
        onSubmitEditing={() => void onContinue()}
        accessibilityLabel="Email"
        error={error}
      />

      <Button label="Continue" variant="dark" shape="pill" fullWidth loading={sending} onPress={() => void onContinue()} />

      <SocialRow providers={providers} />

      <Button label="Skip for now" variant="ghost" size="small" onPress={onSkip} style={styles.skip} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  titleBlock: { gap: v2Space.sheetGap },
  skip: { alignSelf: 'center' },
});
