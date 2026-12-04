import { v2Space } from '@moment/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BottomSheet, Button, TextField } from '@/components/v2';
import { parseInviteCode } from '../labels';

/**
 * "Join with invite code" (New user 1979:4316). Not drawn in Figma: a sheet
 * with one field that takes the invite link or the code from it, then opens
 * Join from invite.
 */
export function JoinCodeSheet({ visible, onClose, onCode }: { visible: boolean; onClose: () => void; onCode: (token: string) => void }) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [wasVisible, setWasVisible] = useState(false);
  if (visible && !wasVisible) {
    setWasVisible(true);
    setValue('');
    setError(null);
  }
  if (!visible && wasVisible) setWasVisible(false);

  const submit = () => {
    const token = parseInviteCode(value);
    if (!token) {
      setError('Enter the 8-character code or the link your friend sent');
      return;
    }
    onCode(token);
  };

  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      title="Join with invite code"
      subtitle="Type the 8-character code, or paste the invite link."
      footer={<Button label="Continue" onPress={submit} disabled={!value.trim()} />}
    >
      <View style={styles.body}>
        <TextField
          label="Invite code or link"
          placeholder="e.g. CUZ7SWAT"
          value={value}
          onChangeText={(v) => {
            setValue(v);
            setError(null);
          }}
          error={error}
          autoCapitalize="characters"
          autoCorrect={false}
          returnKeyType="go"
          onSubmitEditing={submit}
          autoFocus
        />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { gap: v2Space.sheetGap },
});
