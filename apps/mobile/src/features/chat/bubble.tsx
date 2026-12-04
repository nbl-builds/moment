import { v2Bookings, v2Colors, v2GroupInside, v2Opacity, v2Radii } from '@moment/shared';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { Pill, V2Text } from '@/components/v2';
import { api } from '@/lib/api';
import { messageTime } from './format';
import { VoiceNote } from './voice-note';

const C = v2Bookings;

export interface ChatItem {
  id: string;
  mine: boolean;
  body: string | null;
  createdAt: string;
  /** Photos in `chat-attachments`. */
  photos: string[];
  /** A voice note kept on this device (upload is mocked). */
  voice?: { uri: string; durationMs: number };
  /** Optimistic message not confirmed by the server yet. */
  sending?: boolean;
  failed?: boolean;
  /** Group chat: who sent it (name on top of their bubble, 30pt avatar beside it; Chat 1974:4270). */
  sender?: { name: string; photo: string | null; official?: boolean };
}

/**
 * One message (Chat with provider 1996:3681 / 3685): theirs white on the
 * left, mine dark on the right, radius 18 with a 6pt corner by the sender,
 * the time under the text. A day label shows above the first message of a day.
 */
export function Bubble({ item, day }: { item: ChatItem; day?: string }) {
  const time = item.sending ? 'Sending' : item.failed ? 'Not sent' : messageTime(item.createdAt);
  const who = item.mine ? 'You' : (item.sender?.name ?? 'They');
  const sender = !item.mine && item.sender ? item.sender : null;
  const content = (
    <View
      style={[styles.row, item.mine && styles.rowMine, sender && styles.flexShrink]}
      accessible
      accessibilityLabel={`${who} said ${item.body ?? (item.voice ? 'a voice note' : 'a photo')}, ${time}`}
    >
      {item.photos.map((path) => (
        <Photo key={path} path={path} />
      ))}
      {item.voice && <VoiceNote uri={item.voice.uri} durationMs={item.voice.durationMs} mine={item.mine} />}
      <View style={[styles.bubble, item.mine ? styles.mine : styles.theirs, item.failed && styles.failed, !item.body && styles.timeOnly]}>
        {sender ? (
          <View style={styles.senderLine}>
            <V2Text variant="body12Bold" color="muted" numberOfLines={1} style={styles.flexShrink}>
              {sender.name}
            </V2Text>
            {sender.official ? <Pill label="Official" variant="lime" /> : null}
          </View>
        ) : null}
        {item.body ? (
          <V2Text variant="body14Medium" color={item.mine ? 'textOnDark' : 'dark'} style={styles.text}>
            {item.body}
          </V2Text>
        ) : null}
        <V2Text variant="body12Medium" color={item.mine ? 'mutedOnDark' : 'muted'}>
          {time}
        </V2Text>
      </View>
    </View>
  );
  const row = sender ? (
    <View style={styles.senderRow}>
      <SenderAvatar name={sender.name} photo={sender.photo} />
      {content}
    </View>
  ) : (
    content
  );
  if (!day) return row;
  return (
    <View style={styles.dayBlock}>
      <V2Text variant="body12Medium" color="muted" align="center" accessibilityRole="header">
        {day}
      </V2Text>
      {row}
    </View>
  );
}

/** 30pt round photo (or initial) beside someone else's message in a group chat. */
export function SenderAvatar({ name, photo }: { name: string; photo: string | null }) {
  return (
    <View style={styles.avatar}>
      {photo ? (
        <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : (
        <V2Text variant="body12Bold" color="dark">
          {name.charAt(0).toUpperCase()}
        </V2Text>
      )}
    </View>
  );
}

/** A photo from the private bucket (short-lived signed URL). */
function Photo({ path }: { path: string }) {
  const url = useQuery({ queryKey: ['chat', 'attachment', path], queryFn: () => api.chat.attachmentUrl(path), staleTime: 50 * 60_000 });
  return (
    <View style={styles.photo}>
      {url.data && <Image source={url.data} style={StyleSheet.absoluteFill} contentFit="cover" transition={150} accessibilityLabel="Photo" />}
    </View>
  );
}

/** "…" while the provider is typing: a small white bubble with three dots. */
export function TypingBubble() {
  return (
    <View style={styles.row} accessible accessibilityLabel="Typing">
      <View style={[styles.bubble, styles.theirs, styles.typing]}>
        <View style={styles.dot} />
        <View style={styles.dot} />
        <View style={styles.dot} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  senderLine: { flexDirection: 'row', alignItems: 'center', gap: C.messageGap },
  row: { alignItems: 'flex-start', gap: C.bubbleGap },
  rowMine: { alignItems: 'flex-end' },
  flexShrink: { flexShrink: 1 },
  senderRow: { flexDirection: 'row', alignItems: 'flex-end', gap: v2GroupInside.senderGap },
  avatar: {
    width: v2GroupInside.senderAvatar,
    height: v2GroupInside.senderAvatar,
    borderRadius: v2Radii.round,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.limeSoft,
  },
  dayBlock: { gap: C.messageGap },
  bubble: {
    maxWidth: C.bubbleText + C.bubbleX * 2,
    paddingHorizontal: C.bubbleX,
    paddingVertical: C.bubbleY,
    gap: C.bubbleGap,
    borderRadius: C.bubbleRadius,
  },
  text: { maxWidth: C.bubbleText },
  theirs: { backgroundColor: v2Colors.card, borderBottomLeftRadius: C.bubbleTail },
  mine: { backgroundColor: v2Colors.dark, borderBottomRightRadius: C.bubbleTail },
  timeOnly: { paddingVertical: C.bubbleGap },
  failed: { opacity: v2Opacity.overlay },
  photo: {
    width: C.chatPhoto,
    height: C.chatPhoto,
    borderRadius: C.bubbleRadius,
    overflow: 'hidden',
    backgroundColor: v2Colors.card,
  },
  typing: { flexDirection: 'row', alignItems: 'center', gap: C.bubbleGap },
  dot: { width: C.chatDot, height: C.chatDot, borderRadius: v2Radii.round, backgroundColor: v2Colors.subtle },
});
