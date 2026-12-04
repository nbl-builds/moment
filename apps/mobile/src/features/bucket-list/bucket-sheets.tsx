import { v2BucketList, v2Colors, v2Opacity, v2Radii, type BucketListVisibility } from '@moment/shared';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { showToast } from '@/components/toast';
import { Icon } from '@/components/ui';
import { BottomSheet, Button, RadioRow, V2Text } from '@/components/v2';
import { useLoginSheet } from '@/features/auth/login-sheet-provider';
import { useSuggestSheet } from '@/features/groups/suggest-sheet';
import { api } from '@/lib/api';
import { ListNameSheet } from './components/list-name-sheet';
import { OptionRow } from './components/option-row';
import { placesText } from './labels';
import { useBucketLists, useBucketMutations, useSavedListings, type SaveTarget } from './queries';

const B = v2BucketList;

// Save flow (App Design 2): a heart opens "choose" (2000:3180), then "Save to a
// list" (2000:3435) or "New list" (2000:3690), ending on "Saved" (2000:3933).
// Guests get the Login to save sheet. "Suggest to a group" opens the Suggest to
// a group sheet (1977:4265).

/** Time for one sheet to close before the next opens. */
const SHEET_SWAP_MS = 300;

type Step = 'choose' | 'pick' | 'new' | 'saved' | null;

/** What the choose sheet shows at the top: the item's photo, name and "Salon · F-7 Markaz, Islamabad". */
export interface SavePreview {
  name: string;
  subtitle?: string | null;
  image?: string | null;
}

interface BucketSheetsValue {
  /** Heart on a service, trip or result card. */
  openForListing: (listingId: string, preview?: SavePreview) => void;
  /** Heart on a business or solo pro page. */
  openForBusiness: (businessId: string, preview?: SavePreview) => void;
  /** "New list" on the Lists screen: makes an empty list. */
  openNewList: () => void;
}

const Ctx = createContext<BucketSheetsValue | null>(null);

export function BucketSheetsProvider({ children }: { children: ReactNode }) {
  const { openLoginSheet } = useLoginSheet();
  const { openSuggest } = useSuggestSheet();
  const saved = useSavedListings();
  const lists = useBucketLists();
  const { addToList, removeFromList, createAndAdd, createList } = useBucketMutations();

  const [step, setStep] = useState<Step>(null);
  const [target, setTarget] = useState<SaveTarget | null>(null);
  const [preview, setPreview] = useState<SavePreview | null>(null);
  /** The list chosen on "Save to a list"; null follows the default. */
  const [picked, setPicked] = useState<string | null>(null);
  const [done, setDone] = useState<{ id: string; name: string } | null>(null);

  const close = useCallback(() => setStep(null), []);

  const open = useCallback(
    (t: SaveTarget, p?: SavePreview) => {
      if (!saved.signedIn) {
        openLoginSheet({ reason: 'save' });
        return;
      }
      setTarget(t);
      setPreview(p ?? null);
      setPicked(null);
      setStep('choose');
    },
    [saved, openLoginSheet],
  );
  const openNewList = useCallback(() => {
    if (!saved.signedIn) {
      openLoginSheet({ reason: 'save' });
      return;
    }
    setTarget(null);
    setStep('new');
  }, [saved, openLoginSheet]);

  const value = useMemo(
    () => ({
      openForListing: (id: string, p?: SavePreview) => open({ kind: 'listing', id }, p),
      openForBusiness: (id: string, p?: SavePreview) => open({ kind: 'business', id }, p),
      openNewList,
    }),
    [open, openNewList],
  );

  const viewList = (listId: string) => router.push({ pathname: '/bucket-list/[id]', params: { id: listId } });

  const rows = lists.data ?? [];
  const holding = target ? saved.listsForTarget(target) : [];
  /** Default pick: the list that already holds it, else the newest list. */
  const chosen = picked ?? holding[0] ?? rows[0]?.id ?? null;
  const chosenRow = rows.find((r) => r.id === chosen);
  const removing = chosen !== null && holding.includes(chosen);

  const addToBucket = () => {
    if (lists.isSuccess && rows.length === 0) setStep('new');
    else setStep('pick');
  };

  const suggest = () => {
    if (!target) return;
    setStep(null);
    // Let the Save sheet slide away before the next one opens.
    setTimeout(() => openSuggest({ target, preview }), SHEET_SWAP_MS);
  };

  const saveToPicked = () => {
    if (!target || !chosenRow) return;
    if (removing) {
      removeFromList.mutate({ listId: chosenRow.id, target });
      setStep(null);
      showToast(`Removed from ${chosenRow.name}`);
      return;
    }
    addToList.mutate({ listId: chosenRow.id, target });
    setDone({ id: chosenRow.id, name: chosenRow.name });
    setStep('saved');
  };

  const create = (name: string, visibility: BucketListVisibility) => {
    if (!target) {
      createList.mutate(
        { name, visibility },
        {
          onSuccess: (list) => {
            setStep(null);
            showToast(`Created ${list.name}`, { label: 'View', onPress: () => viewList(list.id) });
          },
        },
      );
      return;
    }
    createAndAdd.mutate(
      { name, visibility, target },
      {
        onSuccess: (list) => {
          setDone({ id: list.id, name: list.name });
          setStep('saved');
        },
      },
    );
  };

  const photo = api.media.url(preview?.image ?? null);

  return (
    <Ctx.Provider value={value}>
      {children}

      {/* Save: choose (2000:3404) */}
      <BottomSheet visible={step === 'choose'} onRequestClose={close} accessibilityLabel="Save">
        {preview ? (
          <View style={styles.header}>
            <View style={styles.headerPhoto}>{photo ? <Image source={photo} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}</View>
            <View style={styles.flex}>
              <V2Text variant="body16Bold" color="dark" numberOfLines={1}>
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
        <OptionRow icon="v2-heart" title="Add to a bucket list" subtitle="Keep it for later" onPress={addToBucket} />
        <OptionRow icon="v2-users" title="Suggest to a group" subtitle="Your group can vote on it" onPress={suggest} />
      </BottomSheet>

      {/* Save: pick a list (2000:3659) */}
      <BottomSheet
        visible={step === 'pick'}
        onRequestClose={close}
        title="Save to a list"
        subtitle={preview?.name}
        footer={<Button label={removing ? 'Remove from list' : 'Save'} onPress={saveToPicked} disabled={!chosenRow} />}
      >
        {lists.isPending ? <ActivityIndicator color={v2Colors.dark} /> : null}
        {lists.isError ? (
          <Pressable onPress={() => void lists.refetch()} accessibilityRole="button">
            <V2Text variant="body14Medium" color="orangeText">
              Couldn’t load your lists. Tap to try again.
            </V2Text>
          </Pressable>
        ) : null}
        {rows.map((list) => {
          const listPhoto = api.media.url(list.thumbnailUrl);
          return (
            <RadioRow
              key={list.id}
              title={list.name}
              subtitle={holding.includes(list.id) ? `${placesText(list.itemCount)} · Saved here` : placesText(list.itemCount)}
              selected={list.id === chosen}
              onPress={() => setPicked(list.id)}
              radioSize="sm"
              style={styles.pickRow}
              leading={<View style={styles.pickPhoto}>{listPhoto ? <Image source={listPhoto} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}</View>}
            />
          );
        })}
        <Pressable
          onPress={() => setStep('new')}
          accessibilityRole="button"
          accessibilityLabel="Create a new list"
          style={({ pressed }) => [styles.createRow, pressed && styles.pressed]}
        >
          <View style={styles.createTile}>
            <Icon name="v2-plus" size={B.plusIcon} v2Color="dark" />
          </View>
          <V2Text variant="body15Bold" color="dark">
            Create a new list
          </V2Text>
        </Pressable>
      </BottomSheet>

      {/* Save: new list (2000:3914) */}
      <ListNameSheet
        visible={step === 'new'}
        mode="new"
        loading={createAndAdd.isPending || createList.isPending}
        onSubmit={create}
        onClose={() => setStep(target && rows.length > 0 ? 'pick' : null)}
      />

      {/* Saved (2000:4157) */}
      <BottomSheet visible={step === 'saved'} onRequestClose={close} accessibilityLabel="Saved">
        <View style={styles.saved}>
          <View style={styles.savedHeart}>
            <Icon name="v2-heart" size={B.savedHeartIcon} v2Color="dark" />
          </View>
          <V2Text variant="h3" color="dark" align="center" accessibilityRole="header">
            {`Saved to ${done?.name ?? 'your list'}`}
          </V2Text>
          <V2Text variant="body14Medium" color="muted" align="center">
            Find it any time in Menu, Bucket List.
          </V2Text>
        </View>
        <View style={styles.buttons}>
          <Button label="Done" variant="grey" size="compact" onPress={close} style={styles.flex} />
          <Button
            label="View list"
            size="compact"
            onPress={() => {
              close();
              if (done) viewList(done.id);
            }}
            style={styles.flex}
          />
        </View>
      </BottomSheet>
    </Ctx.Provider>
  );
}

export function useBucketSheets(): BucketSheetsValue {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useBucketSheets must be used inside BucketSheetsProvider');
  return ctx;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  pressed: { opacity: v2Opacity.pressed },
  header: { flexDirection: 'row', alignItems: 'center', gap: B.optionGap },
  headerPhoto: {
    width: B.headerPhoto,
    height: B.headerPhoto,
    borderRadius: B.headerPhotoRadius,
    overflow: 'hidden',
    backgroundColor: v2Colors.bg,
  },
  pickRow: { padding: B.pickPadding },
  pickPhoto: {
    width: B.pickPhoto,
    height: B.pickPhoto,
    borderRadius: B.pickPhotoRadius,
    overflow: 'hidden',
    backgroundColor: v2Colors.card,
  },
  createRow: { flexDirection: 'row', alignItems: 'center', gap: B.optionGap, paddingHorizontal: B.pickPadding },
  createTile: {
    width: B.pickPhoto,
    height: B.pickPhoto,
    borderRadius: B.pickPhotoRadius,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.limeSoft,
  },
  saved: { alignItems: 'center', gap: B.centerGap },
  savedHeart: {
    width: B.savedHeart,
    height: B.savedHeart,
    borderRadius: v2Radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.lime,
  },
  buttons: { flexDirection: 'row', gap: B.buttonGap },
});
