import { v2Colors, v2GroupInside, v2Opacity, v2Radii, v2Space } from '@moment/shared';
import { useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { showToast } from '@/components/toast';
import { AvatarStack, BottomSheet, Button, RadioRow, V2Text } from '@/components/v2';
import { useSession } from '@/features/auth/use-session';
import { toAvatar } from '@/features/groups/components/people';
import { typeAndCount } from '@/features/groups/labels';
import { activeMembers, insideKeys, useMyGroupPeople, useMyGroups } from '@/features/groups/queries';
import { api } from '@/lib/api';
import { placesText } from '../labels';
import { bucketKeys, useBucketLists } from '../queries';

const S = v2GroupInside;

/**
 * Share a list with a group (Bucket List "Plan it with your crew" > Share,
 * List detail "Start a plan"): members see it on the group's For you and in
 * the list. Without `listId` it asks which list first. Only my own lists.
 */
export function GroupShareSheet({ visible, listId, onClose }: { visible: boolean; listId?: string; onClose: () => void }) {
  const userId = useSession()?.user.id;
  const queryClient = useQueryClient();
  const lists = useBucketLists();
  const groups = useMyGroups();
  const own = (lists.data ?? []).filter((l) => l.role === 'owner');
  const [pickedList, setPickedList] = useState<string | null>(null);
  const [pickedGroup, setPickedGroup] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setPickedList(null);
      setPickedGroup(null);
    }
  }

  const list = own.find((l) => l.id === (listId ?? pickedList)) ?? (listId ? undefined : own[0]);
  const rows = (groups.data ?? []).filter((r) => r.status === 'active');
  const groupId = pickedGroup ?? list?.group_id ?? rows[0]?.group.id ?? null;
  const group = rows.find((r) => r.group.id === groupId)?.group;
  const already = Boolean(list && group && list.group_id === group.id);

  const save = async (to: string | null) => {
    if (!list) return;
    setSaving(true);
    try {
      await api.bucketList.shareWithGroup(list.id, to);
      await queryClient.invalidateQueries({ queryKey: bucketKeys.all(userId) });
      if (list.group_id) void queryClient.invalidateQueries({ queryKey: insideKeys.lists(list.group_id) });
      if (to) void queryClient.invalidateQueries({ queryKey: insideKeys.lists(to) });
      onClose();
      if (to && group) {
        showToast(`${list.name} is shared with ${group.name}`, { label: 'Open', onPress: () => router.push({ pathname: '/group/[id]', params: { id: group.id } }) });
      } else {
        showToast(`${list.name} is no longer shared with a group`);
      }
    } catch {
      showToast('Couldn’t share the list. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  let body;
  if (lists.isPending || groups.isPending) {
    body = <ActivityIndicator color={v2Colors.dark} />;
  } else if (lists.isError || groups.isError) {
    body = (
      <Pressable onPress={() => void Promise.all([lists.refetch(), groups.refetch()])} accessibilityRole="button">
        <V2Text variant="body14Medium" color="orangeText">
          Couldn’t load your lists and groups. Tap to try again.
        </V2Text>
      </Pressable>
    );
  } else if (!own.length) {
    body = (
      <V2Text variant="body14Medium" color="muted">
        Make a list first: tap the heart on any shop, pro or trip.
      </V2Text>
    );
  } else if (!rows.length) {
    body = (
      <View style={styles.gap}>
        <V2Text variant="body14Medium" color="muted">
          You’re not in a group yet. Start one with friends or family, then share lists with it.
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
    body = (
      <>
        {!listId ? (
          <>
            <V2Text variant="body14Bold" color="dark">
              List
            </V2Text>
            {own.map((l) => (
              <RadioRow key={l.id} title={l.name} subtitle={placesText(l.itemCount)} selected={l.id === list?.id} onPress={() => setPickedList(l.id)} radioSize="sm" />
            ))}
            <V2Text variant="body14Bold" color="dark">
              Group
            </V2Text>
          </>
        ) : null}
        {rows.map((r) => {
          const people = activeMembers(r.group.members);
          return (
            <RadioRow
              key={r.group.id}
              title={r.group.name}
              subtitle={typeAndCount(r.group.type, people.length)}
              selected={r.group.id === groupId}
              onPress={() => setPickedGroup(r.group.id)}
              leading={(on) => <AvatarStack people={people.map(toAvatar)} max={3} size="lg" on={on ? 'dark' : 'bg'} />}
            />
          );
        })}
        {list?.group_id ? (
          <Pressable onPress={() => void save(null)} accessibilityRole="button" hitSlop={8} style={styles.stop}>
            <V2Text variant="body14Bold" color="orangeText">
              Stop sharing with a group
            </V2Text>
          </Pressable>
        ) : null}
      </>
    );
  }

  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      title="Share with a group"
      subtitle="Members can see the list and suggest places from it."
      footer={
        list && group ? (
          <Button label={already ? `Shared with ${group.name}` : `Share with ${group.name}`} onPress={() => void save(group.id)} loading={saving} disabled={saving || already} />
        ) : null
      }
    >
      {body}
    </BottomSheet>
  );
}

/**
 * "Invite to edit" (List options): friends from my groups can add and remove
 * places. Invite or remove each person here.
 */
export function InviteEditorsSheet({
  visible,
  listId,
  editors,
  onClose,
}: {
  visible: boolean;
  listId: string;
  editors: { user_id: string }[];
  onClose: () => void;
}) {
  const userId = useSession()?.user.id;
  const queryClient = useQueryClient();
  const people = useMyGroupPeople(visible);
  const [busy, setBusy] = useState<string | null>(null);
  const editing = new Set(editors.map((e) => e.user_id));

  const toggle = async (personId: string, name: string) => {
    setBusy(personId);
    try {
      if (editing.has(personId)) {
        await api.bucketList.removeEditor(listId, personId);
        showToast(`${name} can no longer edit`);
      } else {
        await api.bucketList.inviteEditors(listId, [personId]);
        showToast(`${name} can now add places`);
      }
      await queryClient.invalidateQueries({ queryKey: bucketKeys.list(userId, listId) });
    } catch {
      showToast('Couldn’t update. Please try again.');
    } finally {
      setBusy(null);
    }
  };

  let body;
  if (people.isPending) body = <ActivityIndicator color={v2Colors.dark} />;
  else if (people.isError) {
    body = (
      <V2Text variant="body14Medium" color="muted">
        Couldn’t load your people. Check your connection and try again.
      </V2Text>
    );
  } else if (!people.data?.length) {
    body = (
      <V2Text variant="body14Medium" color="muted">
        You can invite people you share a group with. Join or start a group first.
      </V2Text>
    );
  } else {
    body = people.data.map((p) => {
      const on = editing.has(p.id);
      const first = p.display_name.split(' ')[0] ?? p.display_name;
      const photo = api.media.url(p.avatar_url);
      return (
        <View key={p.id} style={styles.person}>
          <View style={styles.avatar}>
            {photo ? (
              <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : (
              <V2Text variant="body14Bold" color="dark">
                {p.display_name.charAt(0).toUpperCase()}
              </V2Text>
            )}
          </View>
          <View style={styles.flex}>
            <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
              {p.display_name}
            </V2Text>
            <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
              {p.group_names.join(', ')}
            </V2Text>
          </View>
          <Pressable
            onPress={() => void toggle(p.id, first)}
            disabled={busy !== null}
            accessibilityRole="button"
            accessibilityLabel={on ? `Remove ${p.display_name} as editor` : `Invite ${p.display_name} to edit`}
            style={({ pressed }) => [styles.key, on ? styles.keyOn : styles.keyOff, pressed && styles.pressed]}
          >
            {busy === p.id ? (
              <ActivityIndicator color={on ? v2Colors.dark : v2Colors.lime} />
            ) : (
              <V2Text variant="body12Bold" color={on ? 'dark' : 'lime'}>
                {on ? 'Remove' : 'Invite'}
              </V2Text>
            )}
          </Pressable>
        </View>
      );
    });
  }

  return (
    <BottomSheet visible={visible} onRequestClose={onClose} title="Invite to edit" subtitle="Friends from your groups can add and remove places.">
      {body}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  gap: { gap: v2Space.stack },
  pressed: { opacity: v2Opacity.pressed },
  stop: { alignSelf: 'center', paddingVertical: S.settingY },
  person: { flexDirection: 'row', alignItems: 'center', gap: S.memberGap },
  avatar: {
    width: S.memberAvatar,
    height: S.memberAvatar,
    borderRadius: v2Radii.round,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.limeSoft,
  },
  key: { minWidth: S.inviteKeyMin, alignItems: 'center', paddingHorizontal: S.suggestX, paddingVertical: S.suggestY, borderRadius: S.suggestRadius },
  keyOn: { backgroundColor: v2Colors.bg },
  keyOff: { backgroundColor: v2Colors.dark },
});
