import { v2Auth, v2Colors, v2Space } from '@moment/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import type { IconName } from '@/components/ui/icons';
import { BottomSheet, Button, V2Text } from '@/components/v2';

export interface PermissionSheetProps {
  visible: boolean;
  icon: IconName;
  title: string;
  body: string;
  confirmLabel: string;
  secondaryLabel: string;
  /** Ask the OS for the permission. The sheet closes whatever the answer. */
  onConfirm: () => Promise<unknown>;
  /** The grey button. Defaults to closing the sheet. */
  onSecondary?: () => void;
  /** After the OS answer, the grey button or a swipe down. */
  onDone: () => void;
}

/**
 * v2 permission sheet (Allow location 2009:3485, Notifications 2009:3722): 72pt
 * lime tile with a 34pt icon, centred H3 and body, dark pill and grey pill.
 */
export function PermissionSheet({ visible, icon, title, body, confirmLabel, secondaryLabel, onConfirm, onSecondary, onDone }: PermissionSheetProps) {
  const [asking, setAsking] = useState(false);

  const confirm = async () => {
    setAsking(true);
    try {
      await onConfirm();
    } catch {
      // A failed request is the same as a "no": carry on.
    } finally {
      setAsking(false);
      onDone();
    }
  };

  return (
    <BottomSheet visible={visible} onRequestClose={onDone} accessibilityLabel={title}>
      <View style={styles.content}>
        <View style={styles.tile} accessible={false}>
          <Icon name={icon} size={v2Auth.permissionIcon} v2Color="dark" />
        </View>
        <V2Text variant="h3" color="dark" align="center" accessibilityRole="header">
          {title}
        </V2Text>
        <V2Text variant="body14Medium" color="muted" align="center">
          {body}
        </V2Text>
        <Button label={confirmLabel} shape="pill" fullWidth loading={asking} onPress={() => void confirm()} />
        <Button label={secondaryLabel} variant="grey" shape="pill" fullWidth disabled={asking} onPress={onSecondary ?? onDone} />
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  content: { alignItems: 'center', gap: v2Space.sheetGap },
  tile: {
    width: v2Auth.permissionTile,
    height: v2Auth.permissionTile,
    borderRadius: v2Auth.permissionTileRadius,
    backgroundColor: v2Colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
