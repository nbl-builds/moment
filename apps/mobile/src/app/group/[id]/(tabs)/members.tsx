import { v2Colors, v2Groups, v2GroupInside, v2Opacity, v2Radii, v2Space, type GroupType } from '@moment/shared';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Fragment, useState } from 'react';
import { Linking, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { BackButton, BottomSheet, Button, PageTitle, Pill, RadioRow, Toggle, V2Text } from '@/components/v2';
import { OptionRow } from '@/features/bucket-list/components/option-row';
import { GROUP_TYPE_META, GROUP_TYPE_ORDER, inviteLink, memberCount, typeLabel, whoCanJoin } from '@/features/groups/labels';
import { useGroup, useJoinRequests, useMemberPhones, useMembership, useRefreshGroups, type GroupDetail, type GroupMember } from '@/features/groups/queries';
import { shareInvite } from '@/features/groups/share';
import { useHideTabBarWhile } from '@/features/navigation/tab-bar-visibility';
import { api } from '@/lib/api';

const S = v2GroupInside;

type Sheet = { kind: 'member'; userId: string } | { kind: 'type' } | { kind: 'join' } | { kind: 'phones' } | { kind: 'leave' } | { kind: 'delete' } | null;

/**
 * Members (1976:4114): invite card, join requests for admins, the member list
 * (quiz badge, Admin), group settings (type, who can join, phone numbers;
 * admins change them) and Leave group. Owners and admins manage roles and
 * remove people; phone numbers show only when the group doesn't hide them.
 */
export default function MembersScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const group = useGroup(id);
  const g = group.data;
  const { me, isAdmin, isOwner, active } = useMembership(g);
  const refresh = useRefreshGroups();
  const requests = useJoinRequests(id, isAdmin);
  const phones = useMemberPhones(id, Boolean(g && !g.hide_phone));
  const [sheet, setSheet] = useState<Sheet>(null);
  const [busy, setBusy] = useState(false);
  useHideTabBarWhile(sheet !== null);

  if (!g) return null;
  const close = () => setSheet(null);
  const waiting = requests.data?.length ?? 0;
  const selected = sheet?.kind === 'member' ? active.find((m) => m.user_id === sheet.userId) : undefined;

  const run = async (fn: () => Promise<unknown>, done: string, after?: () => void) => {
    setBusy(true);
    try {
      await fn();
      await refresh();
      close();
      showToast(done);
      after?.();
    } catch {
      showToast('Couldn’t do that. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const settings = [
    { key: 'type' as const, label: 'Group type', value: typeLabel(g.type) },
    { key: 'join' as const, label: 'Who can join', value: whoCanJoin(g) },
    { key: 'phones' as const, label: 'Phone numbers', value: g.hide_phone ? 'Hidden' : 'Shown to members' },
  ];

  return (
    <View style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: v2Space.screenBottom }}
        refreshControl={<RefreshControl refreshing={group.isRefetching} onRefresh={() => void refresh()} />}
      >
        <BackButton />
        <PageTitle title="Members" subtitle={`${g.name} · ${memberCount(active.length)} · ${g.visibility === 'private' ? 'Private' : 'Public'}`} />
        <View style={styles.content}>
          <View style={styles.invite}>
            <View style={styles.flex}>
              <V2Text variant="body16Bold" color="dark">
                Invite friends
              </V2Text>
              <V2Text variant="body12Medium" color="darkRaised" numberOfLines={1}>
                {`${inviteLink(g.invite_code)} · ${g.invite_code}`}
              </V2Text>
            </View>
            <Pressable onPress={() => shareInvite(g)} accessibilityRole="button" accessibilityLabel="Share invite" style={({ pressed }) => [styles.share, pressed && styles.pressed]}>
              <V2Text variant="body14Bold" color="lime">
                Share
              </V2Text>
            </Pressable>
          </View>

          {isAdmin && (waiting > 0 || g.visibility === 'public') ? (
            <View style={styles.list}>
              <SettingRow label={waiting ? `Join requests (${waiting})` : 'Join requests'} value={waiting ? 'Waiting' : 'None'} onPress={() => router.push({ pathname: '/group/[id]/requests', params: { id: g.id } })} />
            </View>
          ) : null}

          <View style={styles.list}>
            {active.map((m, i) => (
              <Fragment key={m.user_id}>
                {i > 0 ? <View style={styles.divider} /> : null}
                <MemberRow member={m} me={me} onPress={() => setSheet({ kind: 'member', userId: m.user_id })} />
              </Fragment>
            ))}
          </View>

          <View style={styles.list}>
            {settings.map((s, i) => (
              <Fragment key={s.key}>
                {i > 0 ? <View style={styles.divider} /> : null}
                <SettingRow label={s.label} value={s.value} onPress={isAdmin ? () => setSheet({ kind: s.key }) : undefined} />
              </Fragment>
            ))}
          </View>

          <Pressable onPress={() => setSheet({ kind: isOwner ? 'delete' : 'leave' })} accessibilityRole="button" hitSlop={8} style={({ pressed }) => [styles.leave, pressed && styles.pressed]}>
            <V2Text variant="body14Bold" color="orangeText">
              {isOwner ? 'Delete group' : 'Leave group'}
            </V2Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* A member: phone (when shown), admin role, remove. */}
      <BottomSheet visible={sheet?.kind === 'member'} onRequestClose={close} title={selected?.profile?.display_name ?? undefined} subtitle={selected ? roleLine(selected) : undefined}>
        {selected ? (
          <>
            {(() => {
              const phone = phones.data?.find((p) => p.user_id === selected.user_id)?.phone;
              return phone && selected.user_id !== me ? (
                <OptionRow icon="v2-chat" title={phone} subtitle="Call or message" onPress={() => void Linking.openURL(`tel:${phone}`)} />
              ) : null;
            })()}
            {selected.user_id === me ? (
              <V2Text variant="body14Medium" color="muted">
                This is you. Change your interests on For you.
              </V2Text>
            ) : null}
            {isAdmin && selected.user_id !== me && selected.role !== 'owner' ? (
              <>
                {selected.role === 'member' ? (
                  <OptionRow icon="v2-star" title="Make admin" subtitle="Can approve people and change settings" onPress={() => void run(() => api.groups.setRole(g.id, selected.user_id, 'admin'), `${firstOf(selected)} is now an admin`)} />
                ) : (
                  <OptionRow icon="v2-star" title="Remove as admin" subtitle="Stays in the group as a member" onPress={() => void run(() => api.groups.setRole(g.id, selected.user_id, 'member'), `${firstOf(selected)} is a member now`)} />
                )}
                <OptionRow icon="v2-trash" title="Remove from group" subtitle="They can rejoin with an invite" destructive onPress={() => void run(() => api.groups.removeMember(g.id, selected.user_id), `Removed ${firstOf(selected)}`)} />
              </>
            ) : null}
            {!isAdmin && selected.user_id !== me && !phones.data?.some((p) => p.user_id === selected.user_id) ? (
              <V2Text variant="body14Medium" color="muted">
                {g.hide_phone ? 'Phone numbers are hidden in this group. Chat in the group instead.' : 'No phone number on their profile.'}
              </V2Text>
            ) : null}
          </>
        ) : null}
      </BottomSheet>

      <TypeSheet visible={sheet?.kind === 'type'} current={g.type} busy={busy} onClose={close} onSave={(type) => void run(() => api.groups.updateSafety(g.id, { type }), 'Group type saved')} />
      <JoinSheet visible={sheet?.kind === 'join'} group={g} busy={busy} onClose={close} onSave={(s) => void run(() => api.groups.updateSafety(g.id, s), 'Saved')} />

      <BottomSheet
        visible={sheet?.kind === 'phones'}
        onRequestClose={close}
        title="Phone numbers"
        subtitle="When hidden, members chat inside Moment and can’t see each other’s numbers."
      >
        <View style={styles.toggleRow}>
          <View style={styles.flex}>
            <V2Text variant="body14SemiBold" color="dark">
              Hide phone numbers
            </V2Text>
            <V2Text variant="body12Medium" color="muted">
              Recommended for groups with people you don’t know
            </V2Text>
          </View>
          <Toggle
            size="sm"
            value={g.hide_phone}
            disabled={busy}
            onChange={(hide) => void run(() => api.groups.updateSafety(g.id, { hidePhone: hide }), hide ? 'Phone numbers hidden' : 'Members can see phone numbers')}
            accessibilityLabel="Hide phone numbers"
          />
        </View>
      </BottomSheet>

      <BottomSheet
        visible={sheet?.kind === 'leave' || sheet?.kind === 'delete'}
        onRequestClose={close}
        title={sheet?.kind === 'delete' ? `Delete ${g.name}?` : `Leave ${g.name}?`}
        subtitle={sheet?.kind === 'delete' ? 'The chat, suggestions and votes are deleted for everyone. This can’t be undone.' : 'You can join again with an invite.'}
        footer={
          <View style={styles.buttons}>
            <Button
              label={sheet?.kind === 'delete' ? 'Delete group' : 'Leave group'}
              variant="orange"
              loading={busy}
              disabled={busy}
              onPress={() =>
                void run(
                  () => (sheet?.kind === 'delete' ? api.groups.remove(g.id) : api.groups.setMyStatus(g.id, 'left')),
                  sheet?.kind === 'delete' ? `Deleted ${g.name}` : `You left ${g.name}`,
                  () => router.replace('/groups'),
                )
              }
            />
            <Button label="Stay" variant="grey" onPress={close} />
          </View>
        }
      >
        {null}
      </BottomSheet>
    </View>
  );
}

const firstOf = (m: GroupMember) => (m.profile?.display_name ?? 'They').split(' ')[0];
const roleLine = (m: GroupMember) => (m.role === 'owner' ? 'Owner' : m.role === 'admin' ? 'Admin' : 'Member') + (m.profile?.badge?.name ? ` · ${m.profile.badge.name}` : '');

/** Member row (1976:4142): 40pt photo, name ("Hamza (you)"), quiz badge, Admin pill. */
function MemberRow({ member: m, me, onPress }: { member: GroupMember; me: string | undefined; onPress: () => void }) {
  const p = m.profile;
  const photo = api.media.url(p?.avatar_url ?? null);
  const name = `${p?.display_name ?? 'Member'}${m.user_id === me ? ' (you)' : ''}`;
  const badge = p?.badge?.name;
  const admin = m.role === 'owner' ? 'Owner' : m.role === 'admin' ? 'Admin' : null;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={[name, badge, admin].filter(Boolean).join(', ')} style={({ pressed }) => [styles.member, pressed && styles.pressed]}>
      <View style={styles.avatar}>
        {photo ? (
          <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : (
          <V2Text variant="body14Bold" color="dark">
            {(p?.display_name ?? '?').charAt(0).toUpperCase()}
          </V2Text>
        )}
      </View>
      <View style={[styles.flex, styles.memberLines]}>
        <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
          {name}
        </V2Text>
        {badge ? <Pill label={badge} variant="limeSoft" style={styles.badge} /> : null}
      </View>
      {admin ? <Pill label={admin} variant="dark" /> : null}
    </Pressable>
  );
}

/** Settings row (1976:4196): label, muted value and "›" when it can be changed. */
function SettingRow({ label, value, onPress }: { label: string; value: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole={onPress ? 'button' : undefined} accessibilityLabel={`${label}, ${value}`} style={({ pressed }) => [styles.setting, pressed && styles.pressed]}>
      <V2Text variant="body14SemiBold" color="dark" style={styles.flex}>
        {label}
      </V2Text>
      <V2Text variant="body14Medium" color="muted" numberOfLines={1}>
        {value}
      </V2Text>
      {onPress ? (
        <V2Text variant="body16Bold" color="muted">
          ›
        </V2Text>
      ) : null}
    </Pressable>
  );
}

function TypeSheet({ visible, current, busy, onClose, onSave }: { visible: boolean; current: GroupType | null; busy: boolean; onClose: () => void; onSave: (t: GroupType) => void }) {
  return (
    <BottomSheet visible={visible} onRequestClose={onClose} title="Group type" subtitle="Picks on For you follow the group type.">
      {GROUP_TYPE_ORDER.map((t) => (
        <RadioRow key={t} title={GROUP_TYPE_META[t].label} subtitle={GROUP_TYPE_META[t].subtitle} selected={t === current} onPress={() => !busy && t !== current && onSave(t)} radioSize="sm" />
      ))}
    </BottomSheet>
  );
}

type JoinSettings = { visibility: 'public' | 'private'; requiresApproval: boolean; verifiedOnly: boolean; womenOnly: boolean };

/** "Who can join": private or public, and the safety switches for public groups (as in Create group 3). */
function JoinSheet({ visible, group, busy, onClose, onSave }: { visible: boolean; group: GroupDetail; busy: boolean; onClose: () => void; onSave: (s: JoinSettings) => void }) {
  const initial = (): JoinSettings => ({
    visibility: group.visibility === 'public' ? 'public' : 'private',
    requiresApproval: group.requires_approval,
    verifiedOnly: group.verified_only,
    womenOnly: group.women_only,
  });
  const [s, setS] = useState(initial);
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setS(initial());
  }
  const isPublic = s.visibility === 'public';
  const rows: { key: 'requiresApproval' | 'verifiedOnly' | 'womenOnly'; title: string; subtitle: string }[] = [
    { key: 'requiresApproval', title: 'Approve each request', subtitle: 'You accept people before they join' },
    { key: 'verifiedOnly', title: 'Verified members only', subtitle: 'CNIC and phone verified profiles' },
    { key: 'womenOnly', title: 'Women only', subtitle: 'Only women can find and join' },
  ];
  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      title="Who can join"
      footer={<Button label="Save" loading={busy} disabled={busy} onPress={() => onSave({ ...s, requiresApproval: s.requiresApproval || s.womenOnly })} />}
    >
      <RadioRow title="Private" subtitle="Only people you invite can see and join" selected={!isPublic} onPress={() => setS((x) => ({ ...x, visibility: 'private' }))} radioSize="sm" />
      <RadioRow title="Public" subtitle="Anyone can find it and ask to join" selected={isPublic} onPress={() => setS((x) => ({ ...x, visibility: 'public' }))} radioSize="sm" />
      {isPublic
        ? rows.map((r) => {
            const forced = r.key === 'requiresApproval' && s.womenOnly;
            return (
              <View key={r.key} style={styles.toggleRow}>
                <View style={styles.flex}>
                  <V2Text variant="body14SemiBold" color="dark">
                    {r.title}
                  </V2Text>
                  <V2Text variant="body12Medium" color="muted">
                    {forced ? 'Always on for women-only groups' : r.subtitle}
                  </V2Text>
                </View>
                <Toggle size="sm" value={forced || s[r.key]} disabled={forced} onChange={(v) => setS((x) => ({ ...x, [r.key]: v }))} accessibilityLabel={r.title} />
              </View>
            );
          })
        : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  flex: { flex: 1 },
  pressed: { opacity: v2Opacity.pressed },
  content: { gap: S.membersGap },
  invite: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.inviteCardGap,
    padding: S.inviteCardPadding,
    borderRadius: S.inviteCardRadius,
    backgroundColor: v2Colors.lime,
  },
  share: { paddingHorizontal: S.shareX, paddingVertical: S.shareY, borderRadius: S.shareRadius, backgroundColor: v2Colors.dark },
  list: { paddingVertical: S.listY, borderRadius: S.listRadius, backgroundColor: v2Colors.card },
  divider: { height: S.divider, marginHorizontal: S.memberX, backgroundColor: v2Colors.rowDivider },
  member: { flexDirection: 'row', alignItems: 'center', gap: S.memberGap, paddingHorizontal: S.memberX, paddingVertical: S.memberY },
  avatar: {
    width: S.memberAvatar,
    height: S.memberAvatar,
    borderRadius: v2Radii.round,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.limeSoft,
  },
  memberLines: { gap: S.memberLineGap, alignItems: 'flex-start' },
  badge: { alignSelf: 'flex-start' },
  setting: { flexDirection: 'row', alignItems: 'center', gap: S.memberGap, paddingHorizontal: S.memberX, paddingVertical: S.settingY },
  leave: { alignSelf: 'center', paddingVertical: S.settingY },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Groups.safetyRowGap,
    paddingHorizontal: v2Groups.safetyRowX,
    paddingVertical: v2Groups.safetyRowY,
    borderRadius: v2Groups.optionRadius,
    backgroundColor: v2Colors.bg,
  },
  buttons: { gap: v2Groups.emptyButtonsGap },
});
