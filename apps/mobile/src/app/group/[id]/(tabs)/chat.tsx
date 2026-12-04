import { v2Bookings, v2Colors, v2GroupInside, v2Opacity, v2Radii, v2Space, type Message } from '@moment/shared';
import { useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { BackButton, BottomSheet, Button, V2Text, v2TextStyle } from '@/components/v2';
import { itemView } from '@/features/bucket-list/labels';
import { useSession } from '@/features/auth/use-session';
import { Bubble, SenderAvatar, TypingBubble, type ChatItem } from '@/features/chat/bubble';
import { Composer } from '@/features/chat/composer';
import { dayKey, messageDay } from '@/features/chat/format';
import { photoPaths, useLiveChat } from '@/features/chat/use-live-chat';
import { coverSource } from '@/features/groups/components/people';
import { firstName, memberCount, suggestionTitle, tally } from '@/features/groups/labels';
import { insideKeys, useGroup, useGroupConversation, useMembership, usePolls, useSuggestions, useVotePoll, type Poll, type Suggestion } from '@/features/groups/queries';
import { useHideTabBarWhile } from '@/features/navigation/tab-bar-visibility';
import { api } from '@/lib/api';

const S = v2GroupInside;
const C = v2Bookings;

type Attachment = { type?: string; suggestion_id?: string; poll_id?: string };
type Row =
  | { kind: 'message'; id: string; createdAt: string; item: ChatItem }
  | { kind: 'suggestion'; id: string; createdAt: string; suggestionId: string; senderId: string | null }
  | { kind: 'poll'; id: string; createdAt: string; pollId: string; senderId: string | null };

const cardOf = (m: Message): Attachment | null => {
  const first = (m.attachments as Attachment[])[0];
  return first && (first.type === 'suggestion' || first.type === 'poll') ? first : null;
};

/**
 * Group chat (1974:4248): the group's conversation, live over Supabase
 * Realtime. Others' messages show their name and photo; suggestions come in
 * as cards with a Vote key; "+" can start a vote, shown as a dark vote card
 * members tap to pick. Votes update live over the same channel.
 */
export default function GroupChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useSession()?.user.id;
  if (!me || !id) return null;
  return <GroupChat groupId={id} me={me} />;
}

function GroupChat({ groupId, me }: { groupId: string; me: string }) {
  const insets = useSafeAreaInsets();
  const group = useGroup(groupId);
  const g = group.data;
  const { active } = useMembership(g);
  const conversation = useGroupConversation(groupId);
  const queryClient = useQueryClient();
  // Votes arrive live: refetch the chat votes or suggestions they belong to.
  const onVote = useCallback(
    (e: { kind: 'poll' | 'suggestion' }) =>
      void queryClient.invalidateQueries({ queryKey: e.kind === 'poll' ? insideKeys.polls(groupId) : insideKeys.suggestions(groupId) }),
    [queryClient, groupId],
  );
  const chat = useLiveChat(conversation.data, me, onVote, { presence: true });
  const suggestions = useSuggestions(groupId);
  const [pollOpen, setPollOpen] = useState(false);
  useHideTabBarWhile(pollOpen);

  const people = new Map((g?.members ?? []).filter((m) => m.profile).map((m) => [m.user_id, m.profile as NonNullable<(typeof m)['profile']>]));
  const senderOf = (userId: string | null) => {
    const p = userId ? people.get(userId) : undefined;
    return { name: p ? firstName(p.display_name) : 'Former member', photo: api.media.url(p?.avatar_url ?? null) };
  };

  const messages = chat.messages.data ?? [];
  const pollIds = messages.map((m) => cardOf(m)).filter((a): a is Attachment => a?.type === 'poll').map((a) => a.poll_id as string);
  const polls = usePolls(groupId, pollIds);
  const votePoll = useVotePoll(groupId);

  const rows: Row[] = [
    ...chat.pending.map((item) => ({ kind: 'message' as const, id: item.id, createdAt: item.createdAt, item })),
    ...messages.map((m): Row => {
      const card = cardOf(m);
      if (card?.type === 'suggestion' && card.suggestion_id) return { kind: 'suggestion', id: m.id, createdAt: m.created_at, suggestionId: card.suggestion_id, senderId: m.sender_id };
      if (card?.type === 'poll' && card.poll_id) return { kind: 'poll', id: m.id, createdAt: m.created_at, pollId: card.poll_id, senderId: m.sender_id };
      const mine = m.sender_id === me;
      return {
        kind: 'message',
        id: m.id,
        createdAt: m.created_at,
        item: { id: m.id, mine, body: m.body, createdAt: m.created_at, photos: photoPaths(m), sender: mine ? undefined : senderOf(m.sender_id) },
      };
    }),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // A suggestion card that came in live: load the new suggestion.
  const missing = rows.some((r) => r.kind === 'suggestion' && suggestions.data && !suggestions.data.some((x) => x.id === r.suggestionId));
  const refetchSuggestions = suggestions.refetch;
  const fetching = suggestions.isFetching;
  useEffect(() => {
    if (missing && !fetching) void refetchSuggestions();
  }, [missing, fetching, refetchSuggestions]);

  const cover = coverSource(g?.cover_url);
  const memberIds = active.map((m) => m.user_id);

  const renderRow = (row: Row) => {
    if (row.kind === 'message') return <Bubble item={row.item} />;
    if (row.kind === 'suggestion') {
      const s = suggestions.data?.find((x) => x.id === row.suggestionId);
      if (!s) return <CardState query={suggestions} what="suggestion" />;
      return <SuggestionCard s={s} memberIds={memberIds} sender={senderOf(row.senderId)} mine={row.senderId === me} onOpen={() => router.navigate({ pathname: '/group/[id]/suggestions', params: { id: groupId } })} />;
    }
    const poll = polls.data?.find((p) => p.id === row.pollId);
    if (!poll) return <CardState query={polls} what="poll" />;
    return (
      <PollCard
        poll={poll}
        me={me}
        by={row.senderId === me ? 'You' : senderOf(row.senderId).name}
        onPick={(i) => {
          const current = poll.votes.find((v) => v.user_id === me)?.option_index ?? null;
          votePoll.mutate({ pollId: poll.id, optionIndex: current === i ? null : i }, { onError: () => showToast('Couldn’t save your vote. Please try again.') });
        }}
      />
    );
  };

  let list;
  if (conversation.isError || chat.messages.isError) {
    list = (
      <View style={styles.state}>
        <V2Text variant="h4" color="dark" align="center">
          Couldn’t open the chat
        </V2Text>
        <Button label="Try again" size="small" onPress={() => void (conversation.isError ? conversation.refetch() : chat.messages.refetch())} style={styles.stateButton} />
      </View>
    );
  } else if (!chat.messages.data && !chat.pending.length) {
    list = (
      <View style={[styles.state, styles.center]}>
        <ActivityIndicator color={v2Colors.dark} />
      </View>
    );
  } else if (rows.length === 0) {
    list = (
      <View style={styles.state}>
        <V2Text variant="h4" color="dark" align="center">
          Say salam 👋
        </V2Text>
        <V2Text variant="body14Medium" color="muted" align="center">
          {`Plan with ${g?.name ?? 'your group'}: share ideas, suggest places and start a vote.`}
        </V2Text>
      </View>
    );
  } else {
    list = (
      <FlatList
        inverted
        data={rows}
        keyExtractor={(r) => r.id}
        contentContainerStyle={styles.list}
        ListHeaderComponent={chat.showTyping ? <View style={styles.typing}><TypingBubble /></View> : undefined}
        ItemSeparatorComponent={Gap}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item: row, index }) => {
          // Inverted list: the day chip goes above the first message of each day.
          const older = rows[index + 1];
          const day = !older || dayKey(older.createdAt) !== dayKey(row.createdAt) ? messageDay(row.createdAt, chat.now) : null;
          return (
            <View style={styles.dayBlock}>
              {day ? (
                <View style={styles.dayChip}>
                  <V2Text variant="body12Bold" color="muted" accessibilityRole="header">
                    {day}
                  </V2Text>
                </View>
              ) : null}
              {renderRow(row)}
            </View>
          );
        }}
      />
    );
  }

  // "· 2 online" once someone else has the chat open (you count too).
  const onlineCount = chat.online.filter((id) => memberIds.includes(id)).length;
  const status = onlineCount >= 2 ? `${memberCount(active.length)} · ${onlineCount} online` : memberCount(active.length);

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[styles.header, { paddingTop: insets.top + v2Space.headerTop }]}>
        <BackButton />
        <View style={styles.who} accessible accessibilityRole="header" accessibilityLabel={`${g?.name ?? 'Group chat'}, ${status}`}>
          <View style={styles.avatar}>{cover ? <Image source={cover} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}</View>
          <View style={styles.flex}>
            <V2Text variant="body16Bold" color="dark" numberOfLines={1}>
              {g?.name ?? ' '}
            </V2Text>
            <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
              {status}
            </V2Text>
          </View>
        </View>
      </View>

      {list}

      <View style={[styles.composer, { paddingBottom: v2Space.stack }]}>
        <Composer
          onSend={chat.sendText}
          onPickPhoto={chat.sendPhoto}
          onVoiceNote={chat.sendVoiceNote}
          onTyping={chat.typing}
          onStartPoll={() => setPollOpen(true)}
          disabled={!conversation.data}
          placeholder={g ? `Message ${g.name}` : 'Type a message'}
        />
      </View>

      <StartPollSheet visible={pollOpen} groupId={groupId} onClose={() => setPollOpen(false)} onStarted={() => void chat.messages.refetch()} />
    </KeyboardAvoidingView>
  );
}

/** A suggestion in the chat (plan card style 1974:4290): photo, title, who suggested and votes, lime "Vote". */
function SuggestionCard({
  s,
  memberIds,
  sender,
  mine,
  onOpen,
}: {
  s: Suggestion;
  memberIds: string[];
  sender: { name: string; photo: string | null };
  mine: boolean;
  onOpen: () => void;
}) {
  const view = itemView(s);
  const t = tally(s.votes, memberIds);
  const status = s.status === 'decided' ? 'Decided' : s.status === 'dropped' ? 'Dropped' : `${t.yes} of ${t.total} in`;
  const card = (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={`${mine ? 'You' : sender.name} suggested ${suggestionTitle(s)}, ${status}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.cardTop}>
        <View style={styles.cardPhoto}>{view?.image ? <Image source={view.image} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}</View>
        <View style={styles.flex}>
          <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
            {suggestionTitle(s)}
          </V2Text>
          <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
            {`${mine ? 'You' : sender.name} suggested · ${status}`}
          </V2Text>
        </View>
        <View style={styles.openKey}>
          <V2Text variant="body12Bold" color="dark">
            {s.status === 'open' ? 'Vote' : 'Open'}
          </V2Text>
        </View>
      </View>
      {s.note ? (
        <V2Text variant="body14Medium" color="dark">
          {s.note}
        </V2Text>
      ) : null}
    </Pressable>
  );
  if (mine) return <View style={styles.mineCard}>{card}</View>;
  return (
    <View style={styles.senderRow}>
      <SenderAvatar name={sender.name} photo={sender.photo} />
      <View style={styles.flex}>{card}</View>
    </View>
  );
}

/** A vote started in the chat (1974:4304): dark card, question, options with counts; the leading one lime. Tap to pick, tap again to take back. */
function PollCard({ poll, me, by, onPick }: { poll: Poll; me: string; by: string; onPick: (index: number) => void }) {
  const counts = poll.options.map((_, i) => poll.votes.filter((v) => v.option_index === i).length);
  const top = Math.max(...counts);
  const mine = poll.votes.find((v) => v.user_id === me)?.option_index ?? null;
  return (
    <View style={styles.poll}>
      <V2Text variant="body12Medium" color="mutedOnDark">
        {`${by} started a vote`}
      </V2Text>
      <V2Text variant="body15Bold" color="textOnDark">
        {poll.question}
      </V2Text>
      <View style={styles.options}>
        {poll.options.map((label, i) => {
          const leading = top > 0 && counts[i] === top;
          const count = counts[i] ?? 0;
          return (
            <Pressable
              key={label}
              onPress={() => onPick(i)}
              disabled={Boolean(poll.closed_at)}
              accessibilityRole="button"
              accessibilityLabel={`${label}, ${count} ${count === 1 ? 'vote' : 'votes'}${mine === i ? ', your pick' : ''}`}
              accessibilityState={{ selected: mine === i }}
              style={({ pressed }) => [styles.option, leading ? styles.optionLead : styles.optionOther, pressed && styles.pressed]}
            >
              <V2Text variant="body12Bold" color={leading ? 'dark' : 'textOnDark'}>
                {`${mine === i ? '✓ ' : ''}${label} · ${count}`}
              </V2Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** "Start a vote": a question and 2 to 4 options. */
function StartPollSheet({ visible, groupId, onClose, onStarted }: { visible: boolean; groupId: string; onClose: () => void; onStarted: () => void }) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [saving, setSaving] = useState(false);
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setQuestion('');
      setOptions(['', '']);
    }
  }
  const filled = options.map((o) => o.trim()).filter(Boolean);
  const ready = question.trim().length > 0 && filled.length >= 2 && new Set(filled).size === filled.length;

  const start = async () => {
    setSaving(true);
    try {
      await api.groups.startPoll(groupId, question, filled);
      onStarted();
      onClose();
    } catch {
      showToast('Couldn’t start the vote. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      title="Start a vote"
      subtitle="Everyone in the group can pick one."
      footer={<Button label="Start vote" onPress={() => void start()} loading={saving} disabled={!ready || saving} />}
    >
      <TextInput
        value={question}
        onChangeText={(t) => setQuestion(t.slice(0, 200))}
        placeholder="Dinner on Saturday: Monal or BBQ night?"
        placeholderTextColor={v2Colors.subtle}
        style={[v2TextStyle('body14SemiBold'), styles.field]}
        accessibilityLabel="Question"
      />
      {options.map((o, i) => (
        <TextInput
          key={i}
          value={o}
          onChangeText={(t) => setOptions((prev) => prev.map((x, j) => (j === i ? t.slice(0, 60) : x)))}
          placeholder={`Option ${i + 1}`}
          placeholderTextColor={v2Colors.subtle}
          style={[v2TextStyle('body14SemiBold'), styles.field]}
          accessibilityLabel={`Option ${i + 1}`}
        />
      ))}
      {options.length < S.pollMaxOptions ? (
        <Pressable onPress={() => setOptions((prev) => [...prev, ''])} accessibilityRole="button" hitSlop={6}>
          <V2Text variant="body14Bold" color="dark">
            + Add an option
          </V2Text>
        </Pressable>
      ) : null}
    </BottomSheet>
  );
}

function Gap() {
  return <View style={styles.gap} />;
}

/** A poll or suggestion card whose data hasn't arrived: a spinner, or a retry line when it failed. */
function CardState({ query, what }: { query: { isPending: boolean; isError: boolean; refetch: () => unknown }; what: string }) {
  if (query.isPending) return <ActivityIndicator color={v2Colors.dark} style={styles.cardState} accessibilityLabel={`Loading ${what}`} />;
  if (!query.isError) return null;
  return (
    <Pressable onPress={() => void query.refetch()} accessibilityRole="button" style={styles.cardState}>
      <V2Text variant="body12Medium" color="orangeText" align="center">
        {`Couldn’t load this ${what}. Tap to try again.`}
      </V2Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cardState: { paddingVertical: v2Space.stack },
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  center: { alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  pressed: { opacity: v2Opacity.pressed },
  header: { flexDirection: 'row', alignItems: 'center', gap: C.chatHeaderGap, paddingHorizontal: v2Space.screenX, paddingBottom: v2Space.stack },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: C.chatNameGap },
  avatar: { width: C.chatAvatar, height: C.chatAvatar, borderRadius: v2Radii.round, overflow: 'hidden', backgroundColor: v2Colors.darkRaised },
  list: { paddingHorizontal: v2Space.screenX, paddingTop: v2Space.stack, paddingBottom: C.chatTop },
  gap: { height: C.messageGap },
  typing: { paddingTop: C.messageGap },
  dayBlock: { gap: C.messageGap },
  dayChip: { alignSelf: 'center', paddingHorizontal: S.dayX, paddingVertical: S.dayY, borderRadius: S.dayRadius, backgroundColor: v2Colors.card },
  state: { flex: 1, paddingHorizontal: v2Space.screenX, paddingTop: C.chatTop, gap: v2Space.cardGap },
  stateButton: { marginTop: v2Space.stack, alignSelf: 'center' },
  composer: { paddingHorizontal: v2Space.screenX, paddingTop: v2Space.stack },
  senderRow: { flexDirection: 'row', alignItems: 'flex-end', gap: S.senderGap, maxWidth: C.bubbleText + C.bubbleX * 2 + S.senderAvatar + S.senderGap },
  mineCard: { alignSelf: 'flex-end', width: C.bubbleText + C.bubbleX * 2 },
  card: { gap: S.chatCardGap, padding: C.chatCardPadding, borderRadius: S.chatCardRadius, backgroundColor: v2Colors.card },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: C.chatCardPadding },
  cardPhoto: { width: S.chatCardPhoto, height: S.chatCardPhoto, borderRadius: S.chatCardPhotoRadius, overflow: 'hidden', backgroundColor: v2Colors.bg },
  openKey: { paddingHorizontal: S.suggestX, paddingVertical: S.suggestY, borderRadius: S.suggestRadius, backgroundColor: v2Colors.lime },
  poll: { gap: S.chatCardGap, padding: S.chatCardPadding, borderRadius: S.chatCardRadius, backgroundColor: v2Colors.dark },
  options: { flexDirection: 'row', flexWrap: 'wrap', gap: S.chipGap },
  option: { paddingHorizontal: S.optionX, paddingVertical: S.optionY, borderRadius: S.optionRadius },
  optionLead: { backgroundColor: v2Colors.lime },
  optionOther: { backgroundColor: v2Colors.darkRaised },
  field: { padding: S.notePadding, borderRadius: S.noteRadius, backgroundColor: v2Colors.bg, color: v2Colors.dark },
});
