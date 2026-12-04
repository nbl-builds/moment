import { createPlanSchema, toLocalDate, v2Colors, v2GroupPlans, v2Opacity, v2Radii, v2Sizes, v2Space, type PlanKind } from '@moment/shared';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { Icon } from '@/components/ui/icon';
import { Button, DatePickerSheet, MessageScreen, PageTitle, TextField, Toggle, V2Text } from '@/components/v2';
import { toAvatar } from '@/features/groups/components/people';
import { firstName } from '@/features/groups/labels';
import { useListing } from '@/features/booking/queries';
import { useGroup, useMembership, useSuggestions } from '@/features/groups/queries';
import { PLAN_KIND_META, PLAN_KIND_ORDER, shortDate } from '@/features/plans/labels';
import { useCreatePlan } from '@/features/plans/queries';
import { api } from '@/lib/api';

const P = v2GroupPlans;

/** Plan kind a group type starts on. */
const KIND_FOR_GROUP: Record<string, PlanKind> = { trip_crew: 'trip', family: 'event', friends: 'outing', wedding: 'event', fitness: 'outing', study: 'outing' };

/**
 * Create plan (App Design 2 1977:4167): what it is, name, dates, where,
 * who's coming, split equally and a starter checklist. From a decided
 * suggestion (`suggestionId`) or a list shared with the group (`listId`) the
 * plan starts with those places to vote on.
 */
export default function CreatePlanScreen() {
  const insets = useSafeAreaInsets();
  // listingId (+ start / end): "Add to a group plan" on Tour detail starts a trip plan with that trip and its dates.
  const { id, suggestionId, listId, listingId, start: tripStart, end: tripEnd } = useLocalSearchParams<{
    id: string;
    suggestionId?: string;
    listId?: string;
    listingId?: string;
    start?: string;
    end?: string;
  }>();
  const group = useGroup(id);
  const { me, active } = useMembership(group.data);
  const suggestions = useSuggestions(id, Boolean(suggestionId));
  const list = useQuery({ queryKey: ['bucket-list', 'detail', listId], queryFn: () => api.bucketList.getList(listId as string), enabled: Boolean(listId) });
  const create = useCreatePlan();

  const suggestion = suggestionId ? suggestions.data?.find((s) => s.id === suggestionId) : undefined;
  const listListings = (list.data?.items ?? []).flatMap((i) => (i.listing ? [i.listing.id] : []));
  const trip = useListing(listingId);
  const tripListings = listingId ? [listingId] : [];

  // Starting values: from the suggestion, the list, or the group.
  const [touched, setTouched] = useState(false);
  const [kindPicked, setKind] = useState<PlanKind | null>(null);
  const [title, setTitle] = useState<string | null>(null);
  const [place, setPlace] = useState<string | null>(null);
  const [start, setStart] = useState<string | null>(null);
  const [end, setEnd] = useState<string | null>(null);
  const [left, setLeft] = useState<string[]>([]);
  const [splitEqually, setSplitEqually] = useState(true);
  const [checklist, setChecklist] = useState<boolean | null>(null);
  const [picker, setPicker] = useState<'start' | 'end' | null>(null);
  const [today] = useState(() => toLocalDate(Date.now()));

  const g = group.data;
  const kind = kindPicked ?? (listingId ? 'trip' : g?.type ? (KIND_FOR_GROUP[g.type] ?? 'trip') : 'trip');
  const name = title ?? suggestion?.listing?.title ?? trip.data?.title ?? list.data?.name ?? (g?.destination_city ? `${g.destination_city} trip` : '');
  const where = place ?? suggestion?.listing?.city ?? trip.data?.city ?? g?.destination_city ?? '';
  const tripFrom = tripStart ? toLocalDate(tripStart) : null;
  const tripTo = tripEnd ? toLocalDate(tripEnd) : null;
  const from = start ?? tripFrom ?? (g?.start_date && g.start_date >= today ? g.start_date : null);
  const to = end ?? (tripFrom ? tripTo : null) ?? (g?.end_date && from && g.end_date >= from ? g.end_date : null);
  const withChecklist = checklist ?? kind === 'trip';
  const going = active.filter((m) => m.user_id === me || !left.includes(m.user_id));

  const parsed = createPlanSchema.safeParse({
    groupId: id,
    kind,
    title: name,
    place: where,
    startDate: from ?? undefined,
    endDate: to ?? undefined,
    people: going.map((m) => m.user_id),
    withChecklist,
    splitEqually,
    listingIds: [...listListings, ...tripListings],
    suggestionId: suggestion?.id,
  });
  const titleError = touched && !parsed.success ? (parsed.error.issues.find((i) => i.path[0] === 'title')?.message ?? null) : null;
  const dateError = touched && !parsed.success ? (parsed.error.issues.find((i) => i.path[0] === 'endDate')?.message ?? null) : null;

  const submit = () => {
    setTouched(true);
    if (!parsed.success) return;
    create.mutate(parsed.data, {
      onSuccess: (planId) => {
        showToast(`${parsed.data.title} is on. Everyone can see it now.`);
        router.replace({ pathname: '/group/[id]/plans/[planId]', params: { id, planId } });
      },
      onError: (e) => Alert.alert('Couldn’t create the plan', e.message),
    });
  };

  const togglePerson = (userId: string) => {
    if (userId === me) return;
    setLeft((l) => (l.includes(userId) ? l.filter((x) => x !== userId) : [...l, userId]));
  };

  if (!g) {
    return group.isError ? (
      <MessageScreen title="Couldn’t open this group" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void group.refetch() }} />
    ) : (
      <View style={[styles.screen, styles.loading]}>
        <ActivityIndicator color={v2Colors.dark} accessibilityLabel="Loading" />
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: v2Space.screenBottom }}
        >
          <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Close" style={({ pressed }) => [styles.close, pressed && styles.pressed]}>
            <V2Text variant="body16Bold" color="dark">
              ✕
            </V2Text>
          </Pressable>
          <PageTitle title="New plan" subtitle={g ? `For ${g.name} · everyone gets notified` : undefined} />

          <View style={styles.form}>
            <View style={styles.field}>
              <V2Text variant="body14Bold" color="dark">
                What are you planning?
              </V2Text>
              <View style={styles.kinds} accessibilityRole="radiogroup">
                {PLAN_KIND_ORDER.map((k) => {
                  const on = k === kind;
                  return (
                    <Pressable
                      key={k}
                      onPress={() => setKind(k)}
                      accessibilityRole="radio"
                      accessibilityLabel={PLAN_KIND_META[k].label}
                      accessibilityState={{ selected: on }}
                      style={({ pressed }) => [styles.kind, { backgroundColor: on ? v2Colors.dark : v2Colors.card }, pressed && styles.pressed]}
                    >
                      <Icon name={PLAN_KIND_META[k].icon} size={P.kindIcon} v2Color={on ? 'lime' : 'dark'} />
                      <V2Text variant="body12Bold" color={on ? 'textOnDark' : 'dark'}>
                        {PLAN_KIND_META[k].label}
                      </V2Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <TextField label="Plan name" fill="card" placeholder="Fairy Meadows trek" value={name} onChangeText={setTitle} maxLength={80} error={titleError} returnKeyType="next" />

            <View style={styles.dates}>
              <DateField label="From" value={from} onPress={() => setPicker('start')} />
              <DateField label="To" value={to} onPress={() => setPicker('end')} />
            </View>
            {dateError ? (
              <V2Text variant="body12Medium" color="orangeText">
                {dateError}
              </V2Text>
            ) : null}

            <TextField label="Where" fill="card" placeholder="Fairy Meadows, Gilgit-Baltistan" value={where} onChangeText={setPlace} maxLength={120} returnKeyType="done" />

            {suggestion?.listing || listListings.length ? (
              <V2Text variant="body12Medium" color="muted">
                {suggestion?.listing
                  ? `Starts with ${suggestion.listing.title}${suggestion.status === 'decided' ? ', already decided' : ' to vote on'}.`
                  : `Starts with ${listListings.length} ${listListings.length === 1 ? 'place' : 'places'} from ${list.data?.name ?? 'the list'} to vote on.`}
              </V2Text>
            ) : null}

            <View style={styles.field}>
              <V2Text variant="body14Bold" color="dark">
                Who’s coming?
              </V2Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.people} style={styles.bleed}>
                {active.map((m) => {
                  const on = m.user_id === me || !left.includes(m.user_id);
                  const person = m.profile ? toAvatar(m.profile) : null;
                  const label = m.user_id === me ? 'You' : firstName(m.profile?.display_name);
                  return (
                    <Pressable
                      key={m.user_id}
                      onPress={() => togglePerson(m.user_id)}
                      disabled={m.user_id === me}
                      accessibilityRole="checkbox"
                      accessibilityLabel={label}
                      accessibilityState={{ checked: on, disabled: m.user_id === me }}
                      style={({ pressed }) => [styles.person, pressed && styles.pressed]}
                    >
                      <View style={[styles.ring, on && styles.ringOn]}>
                        <View style={styles.face}>
                          {person?.photo ? (
                            <Image source={person.photo} style={StyleSheet.absoluteFill} contentFit="cover" />
                          ) : (
                            <V2Text variant="body14Bold" color="dark">
                              {label.charAt(0)}
                            </V2Text>
                          )}
                        </View>
                      </View>
                      <V2Text variant="body12SemiBold" color={on ? 'dark' : 'muted'} numberOfLines={1}>
                        {label}
                      </V2Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>

            <View style={styles.settings}>
              <View style={styles.setting}>
                <V2Text variant="body14SemiBold" color="dark" style={styles.flex}>
                  Split costs equally
                </V2Text>
                <Toggle size="sm" value={splitEqually} onChange={setSplitEqually} accessibilityLabel="Split costs equally" />
              </View>
              <View style={styles.setting}>
                <V2Text variant="body14SemiBold" color="dark" style={styles.flex}>
                  Start with a packing checklist
                </V2Text>
                <Toggle size="sm" value={withChecklist} onChange={setChecklist} accessibilityLabel="Start with a packing checklist" />
              </View>
            </View>

            <Button label="Create plan" variant="dark" loading={create.isPending} disabled={!g} onPress={submit} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <DatePickerSheet
        visible={picker !== null}
        value={(picker === 'end' ? to : from) ?? ''}
        initial={new Date(`${(picker === 'end' ? (to ?? from) : from) ?? today}T12:00:00`)}
        minimumDate={new Date(`${picker === 'end' && from ? from : today}T00:00:00`)}
        title={picker === 'end' ? 'Last day' : 'First day'}
        subtitle={name || undefined}
        onConfirm={(d) => {
          if (picker === 'start') {
            setStart(d);
            if (to && to < d) setEnd(d);
          } else setEnd(d);
          setPicker(null);
        }}
        onClose={() => setPicker(null)}
      />
    </View>
  );
}

/** A date box: white, 48 tall, radius 14, "18 Jul" or "Pick a date". */
function DateField({ label, value, onPress }: { label: string; value: string | null; onPress: () => void }) {
  return (
    <View style={[styles.field, styles.flex]}>
      <V2Text variant="body14Bold" color="dark">
        {label}
      </V2Text>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${label}, ${value ? shortDate(value) : 'not set'}`}
        style={({ pressed }) => [styles.box, pressed && styles.pressed]}
      >
        <V2Text variant="body14SemiBold" color={value ? 'dark' : 'subtle'} numberOfLines={1}>
          {value ? shortDate(value) : 'Pick a date'}
        </V2Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  loading: { alignItems: 'center', justifyContent: 'center' },
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  flex: { flex: 1 },
  pressed: { opacity: v2Opacity.pressed },
  close: {
    width: v2Sizes.backButton,
    height: v2Sizes.backButton,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  form: { gap: P.formGap },
  field: { gap: P.fieldGap },
  kinds: { flexDirection: 'row', gap: P.kindsGap },
  kind: { flex: 1, alignItems: 'center', gap: P.kindGap, paddingVertical: P.kindY, borderRadius: P.kindRadius },
  dates: { flexDirection: 'row', gap: P.fieldsRowGap },
  box: { height: P.field, borderRadius: P.fieldRadius, paddingHorizontal: P.fieldX, justifyContent: 'center', backgroundColor: v2Colors.card },
  bleed: { marginHorizontal: -v2Space.screenX },
  people: { gap: P.peopleGap, paddingHorizontal: v2Space.screenX },
  person: { alignItems: 'center', gap: P.personNameGap, maxWidth: P.personAvatar + P.personRing * 4 + P.peopleGap },
  ring: { padding: P.personRing, borderRadius: v2Radii.round, borderWidth: P.personRing, borderColor: 'transparent' },
  ringOn: { borderColor: v2Colors.lime },
  face: {
    width: P.personAvatar,
    height: P.personAvatar,
    borderRadius: v2Radii.round,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.card,
  },
  settings: { paddingVertical: P.settingsY, borderRadius: P.settingsRadius, backgroundColor: v2Colors.card },
  setting: { flexDirection: 'row', alignItems: 'center', gap: P.stepGap, paddingHorizontal: P.settingX, paddingVertical: P.settingY },
});
