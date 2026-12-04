import { type Tables, v2Bookings as C, v2Colors, v2MenuExtras as X, v2Opacity, v2Radii, v2Space } from '@moment/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Linking, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { Icon } from '@/components/ui';
import { BackButton, Button, V2Text } from '@/components/v2';
import { useLoginSheet } from '@/features/auth/login-sheet-provider';
import { useSession } from '@/features/auth/use-session';
import { Bubble, type ChatItem } from '@/features/chat/bubble';
import { Composer } from '@/features/chat/composer';
import { dayKey, messageDay } from '@/features/chat/format';
import { useAppSettings } from '@/features/profile/queries';
import { openSupportTicket } from '@/features/support/api';
import { supportKeys, useOpenTicket, useTicketMessages } from '@/features/support/queries';
import { api } from '@/lib/api';

type SupportMessage = Tables<'support_messages'>;

/** If `app.support` is missing from platform settings. */
const DEFAULT_HOURS = 'Every day, 9am to 11pm';
const OFFICIAL = { name: 'Moment support', photo: null, official: true } as const;

/**
 * Moment support chat (kept screen, no frame; v2 restyle in the style of Chat
 * with provider 1996:3638). One open ticket; with none, the first message opens
 * one. Staff replies arrive by polling.
 */
export default function SupportScreen() {
  const insets = useSafeAreaInsets();
  const session = useSession();
  const settings = useAppSettings();
  const support = settings.data?.support;
  const { openLoginSheet } = useLoginSheet();
  const hours = (support?.hours ?? DEFAULT_HOURS).replace(/^Every day/, 'every day');

  const emailUs = () => {
    const email = support?.email;
    if (!email) return showToast('Email support isn’t available yet');
    Linking.openURL(`mailto:${email}?subject=${encodeURIComponent('Moment support')}`).catch(() => showToast(`Email us at ${email}`));
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <View style={[styles.header, { paddingTop: insets.top + v2Space.headerTop }]}>
        <BackButton />
        <View style={styles.who} accessible accessibilityRole="header" accessibilityLabel={`Moment support. We reply ${hours}`}>
          <View style={styles.avatar}>
            <Icon name="v2-chat" size={C.chatAvatar / 2} v2Color="dark" />
          </View>
          <View style={styles.flex}>
            <V2Text variant="body16Bold" color="dark" numberOfLines={1}>
              Moment support
            </V2Text>
            <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
              {`We reply ${hours}`}
            </V2Text>
          </View>
        </View>
        <Pressable onPress={emailUs} hitSlop={10} accessibilityRole="button" style={({ pressed }) => pressed && styles.pressed}>
          <V2Text variant="body14Bold" color="dark">
            Email us
          </V2Text>
        </Pressable>
      </View>

      {session === undefined ? (
        <View style={[styles.state, styles.center]}>
          <ActivityIndicator color={v2Colors.dark} />
        </View>
      ) : session === null ? (
        <View style={styles.state}>
          <V2Text variant="h4" color="dark" align="center">
            Sign in to chat with us
          </V2Text>
          <V2Text variant="body14Medium" color="muted" align="center">
            Or email us and we’ll get back to you.
          </V2Text>
          <Button label="Sign in" size="small" onPress={() => openLoginSheet()} style={styles.stateButton} />
        </View>
      ) : (
        <Thread me={session.user.id} bottomInset={insets.bottom} />
      )}
    </KeyboardAvoidingView>
  );
}

function Thread({ me, bottomInset }: { me: string; bottomInset: number }) {
  const queryClient = useQueryClient();
  const ticket = useOpenTicket();
  const ticketId = ticket.data?.id;
  const messages = useTicketMessages(ticketId);
  const [pending, setPending] = useState<ChatItem[]>([]);
  const [sending, setSending] = useState(false);

  const send = async (text: string) => {
    const draft: ChatItem = { id: `local-${Date.now()}`, mine: true, body: text, createdAt: new Date().toISOString(), photos: [], sending: true };
    setPending((p) => [draft, ...p]);
    setSending(true);
    try {
      if (ticketId) {
        const sent = await api.support.reply(ticketId, text);
        queryClient.setQueryData<SupportMessage[]>(supportKeys.messages(ticketId), (old = []) => (old.some((m) => m.id === sent.id) ? old : [...old, sent]));
      } else {
        const created = await openSupportTicket(text);
        await queryClient.invalidateQueries({ queryKey: ['support', 'tickets'] });
        await queryClient.invalidateQueries({ queryKey: supportKeys.messages(created.id) });
      }
      setPending((p) => p.filter((x) => x.id !== draft.id));
    } catch {
      setPending((p) => p.map((x) => (x.id === draft.id ? { ...x, sending: false, failed: true } : x)));
      showToast('Message not sent. Try again.');
    } finally {
      setSending(false);
    }
  };

  const items: ChatItem[] = [
    ...pending,
    ...(messages.data ?? []).map((m) => ({
      id: m.id,
      mine: !m.is_staff_reply && m.sender_id === me,
      body: m.body,
      createdAt: m.created_at,
      photos: [],
      sender: m.is_staff_reply ? OFFICIAL : undefined,
    })),
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const loading = ticket.isPending || (Boolean(ticketId) && messages.isPending);
  const failed = ticket.isError || messages.isError;

  let body;
  if (failed)
    body = (
      <View style={styles.state}>
        <V2Text variant="h4" color="dark" align="center">
          Couldn’t load your messages
        </V2Text>
        <Button label="Try again" size="small" onPress={() => void (ticket.isError ? ticket.refetch() : messages.refetch())} style={styles.stateButton} />
      </View>
    );
  else if (loading && !pending.length)
    body = (
      <View style={[styles.state, styles.center]}>
        <ActivityIndicator color={v2Colors.dark} />
      </View>
    );
  else if (items.length === 0)
    body = (
      <View style={styles.state}>
        <V2Text variant="h4" color="dark" align="center">
          How can we help?
        </V2Text>
        <V2Text variant="body14Medium" color="muted" align="center">
          Tell us about a booking, a payment or anything else. Add the date and the shop or pro so we can help faster.
        </V2Text>
      </View>
    );
  else
    body = (
      <FlatList
        inverted
        data={items}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.list}
        ItemSeparatorComponent={Gap}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item, index }) => {
          const older = items[index + 1];
          const day = !older || dayKey(older.createdAt) !== dayKey(item.createdAt) ? messageDay(item.createdAt) : undefined;
          return <Bubble item={item} day={day} />;
        }}
      />
    );

  return (
    <>
      {body}
      <View style={[styles.composer, { paddingBottom: Math.max(bottomInset, v2Space.stack) }]}>
        <Composer onSend={(t) => void send(t)} disabled={ticket.isPending || ticket.isError || (sending && !ticketId)} placeholder="Message Moment support" />
      </View>
    </>
  );
}

function Gap() {
  return <View style={styles.gap} />;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  pressed: { opacity: v2Opacity.pressed },
  flex: { flex: 1 },
  center: { alignItems: 'center', justifyContent: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: C.chatHeaderGap, paddingHorizontal: v2Space.screenX },
  who: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: C.chatNameGap },
  avatar: {
    width: C.chatAvatar,
    height: C.chatAvatar,
    borderRadius: v2Radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.lime,
  },
  state: { flex: 1, gap: X.heroGap, paddingHorizontal: v2Space.screenX, paddingTop: C.chatTop },
  stateButton: { alignSelf: 'center', marginTop: v2Space.stack },
  list: { paddingHorizontal: v2Space.screenX, paddingTop: v2Space.stack, paddingBottom: C.chatTop },
  gap: { height: C.messageGap },
  composer: { paddingHorizontal: v2Space.screenX, paddingTop: v2Space.stack },
});
