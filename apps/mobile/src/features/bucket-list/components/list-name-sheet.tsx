import { bucketListNameSchema, LIMITS, v2Space, type BucketListVisibility } from '@moment/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BottomSheet, Button, SegmentedControl, TextField, V2Text } from '@/components/v2';
import { VISIBILITY_OPTIONS } from '../labels';

export interface ListNameSheetProps {
  visible: boolean;
  /** "New list" (2000:3914) or "Rename list" (2000:4427). */
  mode: 'new' | 'rename';
  /** The current name when renaming. */
  initialName?: string;
  loading?: boolean;
  onSubmit: (name: string, visibility: BucketListVisibility) => void;
  onClose: () => void;
}

/**
 * New list: name plus "Who can see it" (Only me / Shared) and Create list.
 * Rename list: the name and Save. The field is grey with a dark border.
 */
export function ListNameSheet({ visible, mode, initialName = '', loading, onSubmit, onClose }: ListNameSheetProps) {
  const [name, setName] = useState(initialName);
  const [visibility, setVisibility] = useState<BucketListVisibility>('private');
  const [error, setError] = useState<string | null>(null);
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setName(initialName);
      setVisibility('private');
      setError(null);
    }
  }

  const submit = () => {
    const parsed = bucketListNameSchema.safeParse({ name });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Give the list a name');
      return;
    }
    onSubmit(parsed.data.name, visibility);
  };

  const isNew = mode === 'new';
  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      title={isNew ? 'New list' : 'Rename list'}
      subtitle={isNew ? 'Give it a name you’ll remember' : undefined}
      footer={<Button label={isNew ? 'Create list' : 'Save'} onPress={submit} loading={loading} />}
    >
      <TextField
        label="List name"
        value={name}
        onChangeText={(t) => {
          setName(t);
          setError(null);
        }}
        placeholder="Weekend glow up"
        maxLength={LIMITS.bucketListName}
        autoFocus
        returnKeyType="done"
        onSubmitEditing={submit}
        error={error}
      />
      {isNew ? (
        <View style={styles.who}>
          <V2Text variant="body14Bold" color="dark">
            Who can see it
          </V2Text>
          <SegmentedControl options={VISIBILITY_OPTIONS} value={visibility} onChange={setVisibility} tone="dark" />
        </View>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  who: { gap: v2Space.fieldLabel },
});
