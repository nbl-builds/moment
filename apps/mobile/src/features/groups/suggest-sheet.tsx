import { isApiError, v2Colors, v2GroupInside, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, TextInput, View } from 'react-native';
import { showToast } from '@/components/toast';
import { AvatarStack, BottomSheet, Button, RadioRow, V2Text, v2TextStyle } from '@/components/v2';
import { useLoginSheet } from '@/features/auth/login-sheet-provider';
import { useSession } from '@/features/auth/use-session';
import type { SaveTarget } from '@/features/bucket-list/queries';
import { api } from '@/lib/api';
import { toAvatar } from './components/people';
import { typeAndCount } from './labels';
import { activeMembers, useMyGroups, useSuggest } from './queries';

const S = v2GroupInside;
const NOTE_MAX = 280;

/** What the sheet shows at the top: photo, name and "Ali Khan · Rs 28,000 pp". */
export interface SuggestPreview {
  name: string;
  subtitle?: string | null;
  image?: string | null;
}

interface OpenArgs {
  target: SaveTarget;
  preview?: SuggestPreview | null;
  /** Preselect a group (Suggest on a For you pick). */
  groupId?: string;
}

interface SuggestSheetValue {
  openSuggest: (args: OpenArgs) => void;
}

const Ctx = createContext<SuggestSheetValue | null>(null);

/**
 * Suggest to a group (1977:4265): pick one of my groups, add an optional note
 * and send. The suggestion shows in the group's Suggestions and as a card in
 * its chat, where members vote. Opened from the Save sheet, business and solo
 * pro pages, and For you picks.
 */
export function SuggestSheetProvider({ children }: { children: ReactNode }) {
  const signedIn = Boolean(useSession());
  const { openLoginSheet } = useLoginSheet();
  const [args, setArgs] = useState<OpenArgs | null>(null);
  const [visible, setVisible] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [note, setNote] = useState('');

  const openSuggest = useCallback(
    (a: OpenArgs) => {
      if (!signedIn) {
        openLoginSheet({ reason: 'save' });
        return;
      }
      setArgs(a);
      setPicked(a.groupId ?? null);
      setNote('');
      setVisible(true);
    },
    [signedIn, openLoginSheet],
  );
  const value = useMemo(() => ({ openSuggest }), [openSuggest]);

  return (
    <Ctx.Provider value={value}>
      {children}
      <SuggestSheet
        visible={visible}
        args={args}
        picked={picked}
        onPick={setPicked}
        note={note}
        onNote={setNote}
        onClose={() => setVisible(false)}
      />
    </Ctx.Provider>
  );
}

export function useSuggestSheet(): SuggestSheetValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useSuggestSheet must be used inside SuggestSheetProvider');
  return ctx;
}

function SuggestSheet({
  visible,
  args,
  picked,
  onPick,
  note,
  onNote,
  onClose,
}: {
  visible: boolean;
  args: OpenArgs | null;
  picked: string | null;
  onPick: (id: string) => void;
  note: string;
  onNote: (text: string) => void;
  onClose: () => void;
}) {
  const groups = useMyGroups();
  const suggest = useSuggest();
  const rows = (groups.data ?? []).filter((r) => r.status === 'active');
  const chosen = rows.find((r) => r.group.id === picked) ?? rows[0] ?? null;
  const preview = args?.preview ?? null;
  const photo = api.media.url(preview?.image ?? null);

  const send = () => {
    if (!args || !chosen) return;
    const group = chosen.group;
    suggest.mutate(
      {
        groupId: group.id,
        listingId: args.target.kind === 'listing' ? args.target.id : undefined,
        businessId: args.target.kind === 'business' ? args.target.id : undefined,
        note,
      },
      {
        onSuccess: () => {
          onClose();
          showToast(`Sent to ${group.name}`, {
            label: 'Open',
            onPress: () => router.push({ pathname: '/group/[id]/suggestions', params: { id: group.id } }),
          });
        },
        onError: (e) => {
          showToast(isApiError(e) && e.code === 'conflict' ? `Already suggested in ${group.name}. Vote on it there.` : 'Couldn’t send it. Please try again.');
        },
      },
    );
  };

  let body;
  if (groups.isPending) {
    body = <ActivityIndicator color={v2Colors.dark} />;
  } else if (groups.isError) {
    body = (
      <V2Text variant="body14Medium" color="muted">
        Couldn’t load your groups. Check your connection and try again.
      </V2Text>
    );
  } else if (rows.length === 0) {
    body = (
      <View style={styles.empty}>
        <V2Text variant="body14Medium" color="muted">
          You’re not in a group yet. Start one with friends or family, then suggest places to it.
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
        {rows.map((r) => {
          const people = activeMembers(r.group.members);
          return (
            <RadioRow
              key={r.group.id}
              title={r.group.name}
              subtitle={typeAndCount(r.group.type, people.length)}
              selected={r.group.id === chosen?.group.id}
              onPress={() => onPick(r.group.id)}
              leading={(on) => <AvatarStack people={people.map(toAvatar)} max={3} size="lg" on={on ? 'dark' : 'bg'} />}
            />
          );
        })}
        <V2Text variant="body14Bold" color="dark">
          Add a note (optional)
        </V2Text>
        <TextInput
          value={note}
          onChangeText={(t) => onNote(t.slice(0, NOTE_MAX))}
          placeholder="Should we do this in July?"
          placeholderTextColor={v2Colors.subtle}
          multiline
          style={[v2TextStyle('body14SemiBold'), styles.note]}
          accessibilityLabel="Add a note"
        />
      </>
    );
  }

  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      title="Suggest to a group"
      footer={
        rows.length > 0 ? (
          <Button label={chosen ? `Send to ${chosen.group.name}` : 'Send'} onPress={send} loading={suggest.isPending} disabled={!chosen || suggest.isPending} />
        ) : null
      }
    >
      {preview ? (
        <View style={styles.header}>
          <View style={styles.photo}>{photo ? <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}</View>
          <View style={styles.flex}>
            <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
              {preview.name}
            </V2Text>
            {preview.subtitle ? (
              <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
                {preview.subtitle}
              </V2Text>
            ) : null}
          </View>
        </View>
      ) : null}
      {body}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: S.groupRowGap },
  photo: { width: S.sheetPhoto, height: S.sheetPhoto, borderRadius: S.sheetPhotoRadius, overflow: 'hidden', backgroundColor: v2Colors.bg },
  note: {
    minHeight: S.noteField,
    padding: S.notePadding,
    borderRadius: S.noteRadius,
    backgroundColor: v2Colors.bg,
    color: v2Colors.dark,
    textAlignVertical: 'top',
  },
  empty: { gap: v2Space.stack },
});
