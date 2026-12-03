import { openingStatus, v2Bookings, v2Colors, v2Opacity, v2Radii, v2Space, type Message } from '@moment/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { File } from 'expo-file-system';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, Button, Pill, V2Text } from '@/components/v2';
import { useLoginSheetForGuests } from '@/features/auth/guest-gate';
import { useSession } from '@/features/auth/use-session';
import { clock } from '@/features/booking/format';
import { dayMonth, rowPhoto, rowPill } from '@/features/bookings/labels';
import { uploadVoiceNote } from '@/features/bookings/mock';
import { useActiveBookings, useBookingHistory, type BookingRow } from '@/features/bookings/queries';
import { Bubble, TypingBubble, type ChatItem } from '@/features/chat/bubble';
import { Composer } from '@/features/chat/composer';
import { dayKey, messageDay } from '@/features/chat/format';
import { getReplyMinutes, replyLabel } from '@/features/chat/mock';
import { useBusiness } from '@/features/business/queries';
import { ComingNext } from '@/features/placeholders/coming-next';
import { api } from '@/lib/api';

/** How long "typing…" stays up after the last typing event. */
const TYPING_TTL_MS = 4000;
/** Send at most one typing event per this interval. */
const TYPING_THROTTLE_MS = 2500;

/**
 * Chat with provider (1996:3638). One conversation per provider; live over
 * Supabase Realtime, with typing and read state. The booking it is about
 * (`bookingId`, else the next one with this provider) sits on top.
 */
export default function ChatScreen() {
  const { businessId, bookingId } = useLocalSearchParams<{ businessId: string; bookingId?: string }>();
  const session = useSession();
  useLoginSheetForGuests('message');
  if (session === null) return <ComingNext title="Chat" note="Log in to chat with providers." />;
  if (!session || !businessId) return <View style={[styles.screen, styles.center]}><ActivityIndicator color={v2Colors.dark} /></View>;
  return <Chat businessId={businessId} bookingId={bookingId} me={session.user.id} />;
}

function Chat({ businessId, bookingId, me }: { businessId: string; bookingId?: string; me: string }) {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const business = useBusiness(businessId);
  const biz = business.data;
  const active = useActiveBookings();
  const history = useBookingHistory();
  const replyMinutes = useQuery({ queryKey: ['chat', 'reply-minutes', businessId], queryFn: () => getReplyMinutes(businessId), staleTime: Infinity });
  const booking =
    [...(active.data ?? []), ...(history.data ?? [])].find((b) => (bookingId ? b.id === bookingId : b.business.id === businessId)) ?? null;

  const conversation = useQuery({
    queryKey: ['chat', 'conversation', businessId, me],
    queryFn: () => api.chat.startWithBusiness(businessId),
    staleTime: Infinity,
  });
  const conversationId = conversation.data?.id;
  const messagesKey = ['chat', 'messages', conversationId] as const;
  const messages = useQuery({
    queryKey: messagesKey,
    queryFn: () => api.chat.listMessages(conversationId as string, { limit: 100 }),
    enabled: Boolean(conversationId),
  });

  // Local-only items: messages being sent, and voice notes (upload is mocked).
  const [pending, setPending] = useState<ChatItem[]>([]);
  const [typingUntil, setTypingUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const channel = useRef<{ typing: () => void; leave: () => void } | null>(null);
  const lastTyping = useRef(0);

  const markRead = useCallback(() => {
    if (!conversationId) return;
    api.chat
      .markRead(conversationId)
      .then(() => queryClient.invalidateQueries({ queryKey: ['bookings', 'unread'] }))
      .catch(() => undefined);
  }, [conversationId, queryClient]);

  useEffect(() => {
    if (!conversationId) return;
    markRead();
    const joined = api.chat.join(
      conversationId,
      {
        message: ({ type, message }) => {
          queryClient.setQueryData<Message[]>(['chat', 'messages', conversationId], (old = []) =>
            type === 'INSERT'
              ? old.some((m) => m.id === message.id)
                ? old
                : [message, ...old]
              : old.map((m) => (m.id === message.id ? message : m)),
          );
          if (type === 'INSERT' && message.sender_id !== me) {
            setTypingUntil(0);
            markRead();
          }
        },
        typing: () => {
          const until = Date.now() + TYPING_TTL_MS;
          setTypingUntil(until);
          setNow(Date.now());
        },
      },
      me,
    );
    channel.current = joined;
    return () => {
      joined.leave();
      channel.current = null;
    };
  }, [conversationId, me, markRead, queryClient]);

  // Hide "typing…" when it goes stale.
  useEffect(() => {
    if (typingUntil <= now) return;
    const t = setTimeout(() => setNow(Date.now()), typingUntil - now + 50);
    return () => clearTimeout(t);
  }, [typingUntil, now]);

  const typing = () => {
    const t = Date.now();
    if (t - lastTyping.current < TYPING_THROTTLE_MS) return;
    lastTyping.current = t;
    channel.current?.typing();
  };

  const sendMessage = async (draft: ChatItem, attachments: { path: string; mimeType?: string }[] = []) => {
    if (!conversationId) return;
    setPending((p) => [draft, ...p]);
    try {
      const sent = await api.chat.send({ conversationId, body: draft.body ?? undefined, attachments });
      queryClient.setQueryData<Message[]>(['chat', 'messages', conversationId], (old = []) =>
        old.some((m) => m.id === sent.id) ? old : [sent, ...old],
      );
      setPending((p) => p.filter((x) => x.id !== draft.id));
    } catch (e) {
      setPending((p) => p.map((x) => (x.id === draft.id ? { ...x, sending: false, failed: true } : x)));
      Alert.alert('Message not sent', e instanceof Error ? e.message : 'Check your connection and try again.');
    }
  };

  const onSend = (text: string) =>
    void sendMessage({ id: `local-${Date.now()}`, mine: true, body: text, createdAt: new Date().toISOString(), photos: [], sending: true });

  const onPickPhoto = async () => {
    if (!conversationId) return;
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    const asset = result.canceled ? null : result.assets[0];
    if (!asset) return;
    const id = `local-${Date.now()}`;
    setPending((p) => [{ id, mine: true, body: null, createdAt: new Date().toISOString(), photos: [], sending: true }, ...p]);
    try {
      const mimeType = asset.mimeType ?? 'image/jpeg';
      const body = await new File(asset.uri).arrayBuffer();
      const file = await api.chat.uploadAttachment(conversationId, { body, contentType: mimeType, extension: mimeType.split('/')[1]?.replace('jpeg', 'jpg') ?? 'jpg' });
      setPending((p) => p.filter((x) => x.id !== id));
      await sendMessage({ id: `${id}-msg`, mine: true, body: null, createdAt: new Date().toISOString(), photos: [file.path], sending: true }, [file]);
    } catch (e) {
      setPending((p) => p.filter((x) => x.id !== id));
      Alert.alert('Photo not sent', e instanceof Error ? e.message : 'Please try again.');
    }
  };

  const onVoiceNote = async (note: { uri: string; durationMs: number }) => {
    if (!conversationId) return;
    const saved = await uploadVoiceNote({ conversationId, uri: note.uri, durationMs: note.durationMs });
    setPending((p) => [
      { id: `voice-${Date.now()}`, mine: true, body: null, createdAt: new Date().toISOString(), photos: [], voice: { uri: saved.localUri, durationMs: saved.durationMs } },
      ...p,
    ]);
  };

  const items: ChatItem[] = [
    ...pending,
    ...(messages.data ?? []).map((m) => ({
      id: m.id,
      mine: m.sender_id === me && !m.sender_business_id,
      body: m.body,
      createdAt: m.created_at,
      photos: (m.attachments as { path?: string }[]).map((a) => a.path).filter((p): p is string => Boolean(p)),
    })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const status = biz ? openingStatus(biz.hours, now, biz.timezone) : null;
  const online = status?.open ?? false;
  const showTyping = typingUntil > now;
  const logo = api.media.url(biz?.logo_url);
  const presence = online
    ? replyMinutes.data
      ? `Usually replies in ${replyLabel(replyMinutes.data)}`
      : 'Open now'
    : status
      ? 'Replies when they open'
      : ' ';
  const bookingCard = booking ? <BookingCard booking={booking} /> : null;

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={[styles.header, { paddingTop: insets.top + v2Space.headerTop }]}>
        <BackButton />
        <View style={styles.who} accessible accessibilityRole="header" accessibilityLabel={`${biz?.name ?? 'Chat'}, ${presence}`}>
          <View style={styles.avatar}>{logo && <Image source={logo} style={StyleSheet.absoluteFill} contentFit="cover" />}</View>
          <View style={styles.flex}>
            <V2Text variant="body16Bold" color="dark" numberOfLines={1}>
              {biz?.name ?? ' '}
            </V2Text>
            <View style={styles.presence}>
              <View style={[styles.presenceDot, { backgroundColor: online ? v2Colors.lime : v2Colors.subtle }]} />
              <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
                {presence}
              </V2Text>
            </View>
          </View>
        </View>
      </View>

      {conversation.isError || messages.isError ? (
        <View style={styles.state}>
          <V2Text variant="h4" color="dark" align="center">
            Couldn’t open this chat
          </V2Text>
          <Button label="Try again" size="small" onPress={() => void (conversation.isError ? conversation.refetch() : messages.refetch())} style={styles.stateButton} />
        </View>
      ) : !messages.data && !pending.length ? (
        <View style={[styles.state, styles.center]}>
          <ActivityIndicator color={v2Colors.dark} />
        </View>
      ) : items.length === 0 ? (
        <View style={styles.state}>
          {bookingCard}
          <V2Text variant="h4" color="dark" align="center" style={styles.emptyTitle}>
            Say salam 👋
          </V2Text>
          <V2Text variant="body14Medium" color="muted" align="center">
            Ask {biz?.name ?? 'the provider'} about your booking, timings or anything else.
          </V2Text>
        </View>
      ) : (
        <FlatList
          inverted
          data={items}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.list}
          ListHeaderComponent={showTyping ? <View style={styles.typing}><TypingBubble /></View> : undefined}
          ListFooterComponent={bookingCard ? <View style={styles.cardWrap}>{bookingCard}</View> : undefined}
          ItemSeparatorComponent={Gap}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item, index }) => {
            // Inverted list: the day label goes above the first message of each day.
            const older = items[index + 1];
            const day = !older || dayKey(older.createdAt) !== dayKey(item.createdAt) ? messageDay(item.createdAt, now) : undefined;
            return <Bubble item={item} day={day} />;
          }}
        />
      )}

      <View style={[styles.composer, { paddingBottom: Math.max(insets.bottom, v2Space.stack) }]}>
        <Composer
          onSend={onSend}
          onPickPhoto={() => void onPickPhoto()}
          onVoiceNote={(n) => void onVoiceNote(n)}
          onTyping={typing}
          disabled={!conversationId}
          placeholder={biz ? `Message ${biz.name}` : 'Type a message'}
        />
      </View>
    </KeyboardAvoidingView>
  );
}

/** The booking this chat is about (1996:3674): photo, title, "Sat 24 Jan · 3:00 PM", status pill. Opens it. */
function BookingCard({ booking: b }: { booking: BookingRow }) {
  const pill = rowPill(b);
  const photo = api.media.url(rowPhoto(b));
  const when = `${dayMonth(b.starts_at)} · ${clock(b.starts_at)}`;
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/reservation/[id]', params: { id: b.id } })}
      accessibilityRole="button"
      accessibilityLabel={`${b.listing.title}, ${when}, ${pill.label}`}
      accessibilityHint="Opens the booking details"
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.cardPhoto}>{photo ? <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}</View>
      <View style={styles.flex}>
        <V2Text variant="body14Bold" color="dark" numberOfLines={1}>
          {b.listing.title}
        </V2Text>
        <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
          {when}
        </V2Text>
      </View>
      <Pill label={pill.label} variant={pill.variant} style={styles.pill} />
    </Pressable>
  );
}

function Gap() {
  return <View style={styles.gap} />;
}

const C = v2Bookings;

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  center: { alignItems: 'center', justifyContent: 'center' },
  flex: { flex: 1 },
  pressed: { opacity: v2Opacity.pressed },
  header: { flexDirection: 'row', alignItems: 'center', gap: C.chatHeaderGap, paddingHorizontal: v2Space.screenX },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: C.chatNameGap },
  avatar: { width: C.chatAvatar, height: C.chatAvatar, borderRadius: v2Radii.round, overflow: 'hidden', backgroundColor: v2Colors.card },
  presence: { flexDirection: 'row', alignItems: 'center', gap: C.chatDotGap },
  presenceDot: { width: C.chatDot, height: C.chatDot, borderRadius: v2Radii.round },
  list: { paddingHorizontal: v2Space.screenX, paddingTop: v2Space.stack, paddingBottom: C.chatTop },
  gap: { height: C.messageGap },
  typing: { paddingTop: C.messageGap },
  cardWrap: { paddingBottom: C.messageGap },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.stack,
    padding: C.chatCardPadding,
    borderRadius: v2Radii.row,
    backgroundColor: v2Colors.card,
  },
  cardPhoto: { width: C.chatCardPhoto, height: C.chatCardPhoto, borderRadius: C.chatCardPhotoRadius, overflow: 'hidden', backgroundColor: v2Colors.bg },
  pill: { alignSelf: 'center' },
  state: { flex: 1, paddingHorizontal: v2Space.screenX, paddingTop: C.chatTop, gap: v2Space.cardGap },
  emptyTitle: { marginTop: v2Space.titleBottom },
  stateButton: { marginTop: v2Space.stack, alignSelf: 'center' },
  composer: { paddingHorizontal: v2Space.screenX, paddingTop: v2Space.stack },
});
