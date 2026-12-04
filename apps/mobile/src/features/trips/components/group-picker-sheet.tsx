import { v2Colors, v2Space } from '@moment/shared';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { AvatarStack, BottomSheet, Button, RadioRow, V2Text } from '@/components/v2';
import { toAvatar } from '@/features/groups/components/people';
import { typeAndCount } from '@/features/groups/labels';
import { activeMembers, useMyGroups, type MyGroupRow } from '@/features/groups/queries';

/** My own groups (active, not hosted trip groups) that can book or plan a trip together. */
export function useOwnGroups() {
  const groups = useMyGroups();
  const rows = (groups.data ?? []).filter((r) => r.status === 'active' && !r.group.trip_slot_id);
  return { ...groups, rows };
}

/**
 * Pick one of my groups (same rows as Suggest to a group 1977:4265): "Change"
 * on Book seats and "Add to a group plan" on Tour detail. No group yet: a
 * way to create one.
 */
export function GroupPickerSheet({
  visible,
  title,
  subtitle,
  action,
  selectedId,
  onPick,
  onClose,
}: {
  visible: boolean;
  title: string;
  subtitle?: string;
  action: string;
  selectedId: string | null;
  onPick: (row: MyGroupRow) => void;
  onClose: () => void;
}) {
  const groups = useOwnGroups();
  const [picked, setPicked] = useState<string | null>(null);
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setPicked(selectedId);
  }
  const chosen = groups.rows.find((r) => r.group.id === picked) ?? groups.rows[0] ?? null;

  let body;
  if (groups.isPending) {
    body = <ActivityIndicator color={v2Colors.dark} />;
  } else if (groups.isError) {
    body = (
      <V2Text variant="body14Medium" color="muted">
        Couldn’t load your groups. Check your connection and try again.
      </V2Text>
    );
  } else if (groups.rows.length === 0) {
    body = (
      <View style={styles.empty}>
        <V2Text variant="body14Medium" color="muted">
          You’re not in a group yet. Start one with friends or family, then plan trips together.
        </V2Text>
        <Button
          label="Create a group"
          onPress={() => {
            onClose();
            router.push('/group/new');
          }}
        />
      </View>
    );
  } else {
    body = groups.rows.map((r) => {
      const people = activeMembers(r.group.members);
      return (
        <RadioRow
          key={r.group.id}
          title={r.group.name}
          subtitle={typeAndCount(r.group.type, people.length)}
          selected={r.group.id === chosen?.group.id}
          onPress={() => setPicked(r.group.id)}
          leading={(on) => <AvatarStack people={people.map(toAvatar)} max={3} size="lg" on={on ? 'dark' : 'bg'} />}
        />
      );
    });
  }

  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      title={title}
      subtitle={subtitle}
      footer={groups.rows.length ? <Button label={action} onPress={() => chosen && onPick(chosen)} disabled={!chosen} /> : undefined}
    >
      <View style={styles.rows}>{body}</View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  rows: { gap: v2Space.cardGap },
  empty: { gap: v2Space.stack },
});
