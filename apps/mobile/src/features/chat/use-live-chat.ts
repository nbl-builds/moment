import type { Message } from '@moment/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { uploadVoiceNote } from '@/features/bookings/mock';
import { api } from '@/lib/api';
import type { ChatItem } from './bubble';

/** How long "typing…" stays up after the last typing event. */
const TYPING_TTL_MS = 4000;
/** Send at most one typing event per this interval. */
const TYPING_THROTTLE_MS = 2500;

export const messagesKey = (conversationId: string | undefined) => ['chat', 'messages', conversationId] as const;

/**
 * One live conversation (Chat with provider, group chat): messages newest
 * first, Supabase Realtime for new messages and typing, read state, and
 * sending text, photos and voice notes (voice upload is mocked) with local
 * "Sending" items until the server confirms.
 */
export function useLiveChat(
  conversationId: string | undefined,
  me: string,
  /** Group chats: a chat vote or suggestion changed (live votes). */
  onVote?: (e: { kind: 'poll' | 'suggestion'; id: string }) => void,
  /** Group chats: share who has the chat open ("2 online"). */
  { presence = false }: { presence?: boolean } = {},
) {
  const queryClient = useQueryClient();
  const messages = useQuery({
    queryKey: messagesKey(conversationId),
    queryFn: () => api.chat.listMessages(conversationId as string, { limit: 100 }),
    enabled: Boolean(conversationId),
  });

  // Local-only items: messages being sent, and voice notes (upload is mocked).
  const [pending, setPending] = useState<ChatItem[]>([]);
  const [typingUntil, setTypingUntil] = useState(0);
  const [online, setOnline] = useState<string[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const channel = useRef<{ typing: () => void; leave: () => void } | null>(null);
  const lastTyping = useRef(0);
  const voteHandler = useRef(onVote);
  useEffect(() => {
    voteHandler.current = onVote;
  }, [onVote]);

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
          queryClient.setQueryData<Message[]>(messagesKey(conversationId), (old = []) =>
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
        vote: (e) => voteHandler.current?.(e),
        ...(presence ? { online: setOnline } : {}),
      },
      me,
    );
    channel.current = joined;
    return () => {
      joined.leave();
      channel.current = null;
      setOnline([]);
    };
  }, [conversationId, me, markRead, queryClient, presence]);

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
      queryClient.setQueryData<Message[]>(messagesKey(conversationId), (old = []) => (old.some((m) => m.id === sent.id) ? old : [sent, ...old]));
      setPending((p) => p.filter((x) => x.id !== draft.id));
    } catch (e) {
      setPending((p) => p.map((x) => (x.id === draft.id ? { ...x, sending: false, failed: true } : x)));
      Alert.alert('Message not sent', e instanceof Error ? e.message : 'Check your connection and try again.');
    }
  };

  const sendText = (text: string) =>
    void sendMessage({ id: `local-${Date.now()}`, mine: true, body: text, createdAt: new Date().toISOString(), photos: [], sending: true });

  const sendPhoto = async () => {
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

  const sendVoiceNote = async (note: { uri: string; durationMs: number }) => {
    if (!conversationId) return;
    const saved = await uploadVoiceNote({ conversationId, uri: note.uri, durationMs: note.durationMs });
    setPending((p) => [
      { id: `voice-${Date.now()}`, mine: true, body: null, createdAt: new Date().toISOString(), photos: [], voice: { uri: saved.localUri, durationMs: saved.durationMs } },
      ...p,
    ]);
  };

  return {
    messages,
    pending,
    now,
    showTyping: typingUntil > now,
    /** People with the chat open, you included (only with `presence`). */
    online,
    typing,
    sendText,
    sendPhoto: () => void sendPhoto(),
    sendVoiceNote: (n: { uri: string; durationMs: number }) => void sendVoiceNote(n),
  };
}

/** Photo paths in a message's attachments. */
export const photoPaths = (m: Message) =>
  (m.attachments as { path?: string }[]).map((a) => a.path).filter((p): p is string => Boolean(p));
