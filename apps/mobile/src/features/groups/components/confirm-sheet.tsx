import { v2Space } from '@moment/shared';
import { StyleSheet, View } from 'react-native';
import { BottomSheet, Button } from '@/components/v2';

/**
 * Yes / No confirm sheet (Delete my account, Delete my data, remove a card,
 * log out): v2 sheet with the question as its title, an orange Yes and a grey No.
 */
export function ConfirmSheet({
  visible,
  title,
  body,
  confirmLabel = 'Yes',
  loading,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  title: string;
  body: string;
  confirmLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      title={title}
      subtitle={body}
      accessibilityLabel={title}
      footer={
        <View style={styles.buttons}>
          <Button label={confirmLabel} variant="orange" shape="pill" fullWidth loading={loading} onPress={onConfirm} />
          <Button label="No" variant="grey" shape="pill" fullWidth onPress={onClose} />
        </View>
      }
    >
      {null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  buttons: { gap: v2Space.cardGap },
});
