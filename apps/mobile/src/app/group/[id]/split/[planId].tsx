import { formatPrice, fromMinorUnits, parsePriceInput, v2Colors, v2GroupInside, v2GroupPlans, v2Opacity, v2Space } from '@moment/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { BackButton, Button, EmptyState, PageTitle, Pill, ProgressBar, SegmentedControl, V2Text, v2TextStyle } from '@/components/v2';
import { PaymentSheet } from '@/features/booking/components/payment-sheet';
import { usePayOptions, type PayOption } from '@/features/booking/payment';
import { toAvatar } from '@/features/groups/components/people';
import { firstName } from '@/features/groups/labels';
import { useGroup, useMembership } from '@/features/groups/queries';
import { Skeleton } from '@/features/home/components/skeleton';
import { Face } from '@/features/plans/components/plan-parts';
import { decidedOption, holdLabel, paidLine, splitSummary } from '@/features/plans/labels';
import { chargeShare, sendPlanReminder } from '@/features/plans/mock';
import { usePlan, useRefreshPlans, useSetSplit, type Plan, type PlanShare } from '@/features/plans/queries';
import { api } from '@/lib/api';

const P = v2GroupPlans;
type Mode = 'equal' | 'custom';

/**
 * Split payment (App Design 2 1974:4167): the booking total, each person's
 * share, paid or pending, "Pay my share" and "Remind 1 pending". The booker
 * or an admin switches to custom amounts or covers someone's share.
 * Payments are mocked (features/plans/mock.ts).
 */
export default function SplitPaymentScreen() {
  const insets = useSafeAreaInsets();
  const { id, planId } = useLocalSearchParams<{ id: string; planId: string }>();
  const group = useGroup(id);
  const { me, active, isAdmin } = useMembership(group.data);
  const plan = usePlan(planId);
  const p = plan.data;

  let body;
  if (!p) {
    body = plan.isError ? (
      <EmptyState title="Couldn’t load the split" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void plan.refetch() }} />
    ) : (
      <>
        <Skeleton width="100%" height={P.mainButton * 2.5} radius={P.darkRadius} />
        <Skeleton width="100%" height={P.mainButton * 4} radius={P.cardRadius} />
      </>
    );
  } else if (!p.split) {
    body = (
      <EmptyState
        title="Not booked yet"
        body="Once someone books for the group, everyone’s share shows here."
        action={{ label: 'Back to the plan', onPress: () => router.back() }}
      />
    );
  } else {
    body = <Split plan={p} split={p.split} me={me} members={active} canManage={isAdmin || p.booked_by === me} />;
  }

  const business = p ? decidedOption(p)?.listing?.business.name : null;
  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: insets.bottom + v2Space.screenBottom }}
          refreshControl={<RefreshControl refreshing={plan.isRefetching} onRefresh={() => void plan.refetch()} />}
        >
          <BackButton />
          <PageTitle title="Split payment" subtitle={p ? [p.title, business].filter(Boolean).join(' · ') : undefined} />
          <View style={styles.content}>{body}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function Split({
  plan: p,
  split,
  me,
  members,
  canManage,
}: {
  plan: Plan;
  split: NonNullable<Plan['split']>;
  me: string | undefined;
  members: ReturnType<typeof useMembership>['active'];
  canManage: boolean;
}) {
  const refresh = useRefreshPlans();
  const setSplit = useSetSplit(p.id);
  const [now] = useState(() => Date.now());
  const [mode, setMode] = useState<Mode>(split.mode === 'custom' ? 'custom' : 'equal');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [paying, setPaying] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [reminding, setReminding] = useState(false);

  const summary = splitSummary(p, me);
  const profiles = new Map(members.map((m) => [m.user_id, m.profile]));
  const shares = [...split.shares].sort((a, b) => Number(b.user_id === me) - Number(a.user_id === me) || (profiles.get(a.user_id)?.display_name ?? '').localeCompare(profiles.get(b.user_id)?.display_name ?? ''));
  const mine = shares.find((s) => s.user_id === me);
  const pendingOthers = shares.filter((s) => s.status === 'pending' && s.user_id !== me);
  const pay = usePayOptions(mine?.amount ?? null);
  const hold = holdLabel(split.hold_until, now);

  const owed = split.total_amount - shares.filter((s) => s.status === 'paid').reduce((sum, s) => sum + s.amount, 0);
  const editing = mode === 'custom' && canManage;
  const typed = (s: PlanShare) => (s.user_id in drafts ? parsePriceInput(drafts[s.user_id] ?? '') : s.amount);
  const customTotal = shares.filter((s) => s.status === 'pending').reduce((sum, s) => sum + (typed(s) ?? 0), 0);
  const customValid = shares.filter((s) => s.status === 'pending').every((s) => typed(s) !== null) && customTotal === owed;
  const changed = Object.keys(drafts).length > 0;

  const changeMode = (next: Mode) => {
    if (!canManage) return showToast('Only the person who booked or a group admin can change the split');
    setMode(next);
    setDrafts({});
    if (next === 'equal' && split.mode !== 'equal') {
      setSplit.mutate({ mode: 'equal' }, { onSuccess: () => showToast('Split equally again'), onError: (e) => Alert.alert('Couldn’t change the split', e.message) });
    }
  };

  const saveAmounts = () => {
    if (!customValid) return;
    const amounts = Object.fromEntries(shares.filter((s) => s.status === 'pending').map((s) => [s.user_id, typed(s) as number]));
    setSplit.mutate(
      { mode: 'custom', amounts },
      {
        onSuccess: () => {
          setDrafts({});
          showToast('Amounts saved');
        },
        onError: (e) => Alert.alert('Couldn’t save the amounts', e.message),
      },
    );
  };

  const payShare = async (option: PayOption, userId?: string) => {
    const share = shares.find((s) => s.user_id === (userId ?? me));
    if (!share) return;
    setSheet(false);
    setPaying(true);
    try {
      const charge = await chargeShare({ planId: p.id, amount: share.amount, method: option.kind, methodId: option.savedId });
      await api.plans.payShare(p.id, { userId, provider: charge.provider, providerRef: charge.providerRef });
      await refresh();
      showToast(userId && userId !== me ? `Covered ${firstName(profiles.get(userId)?.display_name)}’s share` : `Paid ${formatPrice(share.amount)}. Thanks!`);
    } catch (e) {
      Alert.alert('Payment didn’t go through', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setPaying(false);
    }
  };

  const cover = (s: PlanShare) => {
    const name = firstName(profiles.get(s.user_id)?.display_name);
    const option = pay.options.find((o) => !o.disabled);
    if (!option) return;
    Alert.alert(`Cover ${name}’s share?`, `You pay ${formatPrice(s.amount)} for ${name} with ${option.title}. Settle up with them later.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Cover it', onPress: () => void payShare(option, s.user_id) },
    ]);
  };

  const remind = async () => {
    setReminding(true);
    await sendPlanReminder({ planId: p.id, userIds: pendingOthers.map((s) => s.user_id), kind: 'payment' });
    setReminding(false);
    showToast(`Reminded ${pendingOthers.length} ${pendingOthers.length === 1 ? 'person' : 'people'} to pay`);
  };

  return (
    <>
      <View style={styles.dark}>
        <V2Text variant="body12Medium" color="mutedOnDark">
          {`Total for ${shares.length} ${shares.length === 1 ? 'person' : 'people'}`}
        </V2Text>
        <V2Text variant="h2" color="textOnDark">
          {formatPrice(split.total_amount)}
        </V2Text>
        <View style={styles.darkRow}>
          {summary?.each !== null && summary?.each !== undefined ? <Pill label={`${formatPrice(summary.each)} each`} variant="lime" /> : null}
          <V2Text variant="body12Bold" color="mutedOnDark">
            {summary ? paidLine(summary) : ''}
          </V2Text>
        </View>
        <ProgressBar value={summary && summary.count ? summary.paid / summary.count : 0} tone="onDark" style={styles.progress} accessibilityLabel={summary ? paidLine(summary) : undefined} />
      </View>

      <SegmentedControl
        size="sm"
        options={[
          { value: 'equal', label: 'Split equally' },
          { value: 'custom', label: 'Custom amounts' },
        ]}
        value={mode}
        onChange={changeMode}
      />

      <View style={styles.list}>
        {shares.map((s, i) => {
          const person = profiles.get(s.user_id);
          const paid = s.status === 'paid';
          const name = s.user_id === me ? `${firstName(person?.display_name)} (you)` : (person?.display_name ?? 'Member');
          const coveredBy = paid && s.paid_by && s.paid_by !== s.user_id ? firstName(profiles.get(s.paid_by)?.display_name) : null;
          const canCover = canManage && !paid && s.user_id !== me;
          return (
            <Pressable
              key={s.user_id}
              disabled={!canCover || editing}
              onPress={() => cover(s)}
              accessibilityRole={canCover ? 'button' : undefined}
              accessibilityLabel={`${name}, ${formatPrice(s.amount)}, ${paid ? 'paid' : 'pending'}`}
              accessibilityHint={canCover ? 'Cover their share' : undefined}
              style={({ pressed }) => [styles.row, i < shares.length - 1 && styles.divider, pressed && styles.pressed]}
            >
              <Face person={person ? toAvatar(person) : null} size={P.shareAvatar} />
              <View style={styles.lines}>
                <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
                  {name}
                </V2Text>
                <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
                  {coveredBy ? `${formatPrice(s.amount)} · covered by ${coveredBy}` : formatPrice(s.amount)}
                </V2Text>
              </View>
              {editing && !paid ? (
                <TextInput
                  value={drafts[s.user_id] ?? String(fromMinorUnits(s.amount))}
                  onChangeText={(t) => setDrafts((d) => ({ ...d, [s.user_id]: t }))}
                  keyboardType="number-pad"
                  accessibilityLabel={`Amount for ${name}`}
                  style={[v2TextStyle('body14SemiBold'), styles.amount]}
                  maxLength={9}
                />
              ) : (
                <Pill label={paid ? '✓ Paid' : 'Pending'} variant={paid ? 'lime' : 'bg'} />
              )}
            </Pressable>
          );
        })}
      </View>

      {editing ? (
        <View style={styles.customRow}>
          <V2Text variant="body12Medium" color={customValid ? 'muted' : 'orangeText'} style={styles.flex}>
            {customTotal === owed ? `Adds up to ${formatPrice(owed)}` : `${formatPrice(Math.abs(owed - customTotal))} ${customTotal < owed ? 'left to share' : 'too much'}`}
          </V2Text>
          <Button label="Save amounts" variant="dark" size="small" disabled={!changed || !customValid} loading={setSplit.isPending} onPress={saveAmounts} />
        </View>
      ) : null}

      <V2Text variant="body12Medium" color="muted">
        {summary && summary.paid === summary.count
          ? 'Everyone has paid. The booking is paid in full.'
          : `${hold ? `Seats are held until ${hold}. ` : ''}If someone can’t pay, the admin can cover their share.`}
      </V2Text>

      <View style={styles.actions}>
        {mine && mine.status === 'pending' ? (
          <Button label={`Pay my share · ${formatPrice(mine.amount)}`} variant="lime" loading={paying} disabled={editing && changed} onPress={() => setSheet(true)} />
        ) : null}
        {pendingOthers.length ? (
          <Button label={`Remind ${pendingOthers.length} pending`} variant="white" size="compact" loading={reminding} onPress={() => void remind()} />
        ) : null}
      </View>

      <PaymentSheet
        visible={sheet}
        options={pay.options}
        value={pay.options[0]?.id}
        total={mine?.amount ?? null}
        onSelect={(o) => void payShare(o)}
        onAddCard={() => {
          setSheet(false);
          router.push('/payment-methods');
        }}
        onClose={() => setSheet(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  flex: { flex: 1 },
  pressed: { opacity: v2Opacity.pressed },
  content: { gap: P.formGap },
  dark: { paddingHorizontal: P.splitX, paddingVertical: P.splitY, gap: P.splitGap, borderRadius: P.darkRadius, backgroundColor: v2Colors.dark },
  darkRow: { flexDirection: 'row', alignItems: 'center', gap: P.kindsGap },
  progress: { marginTop: P.splitProgressTop },
  list: { paddingVertical: P.settingsY, borderRadius: P.cardRadius, backgroundColor: v2Colors.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: P.stepGap, paddingHorizontal: P.shareX, paddingVertical: P.shareY },
  divider: { borderBottomWidth: v2GroupInside.divider, borderBottomColor: v2Colors.rowDivider },
  lines: { flex: 1, gap: P.lineGap },
  amount: { width: P.amountField, height: P.field, borderRadius: P.fieldRadius, paddingHorizontal: P.fieldX, backgroundColor: v2Colors.bg, color: v2Colors.dark, textAlign: 'right' },
  customRow: { flexDirection: 'row', alignItems: 'center', gap: P.stepGap },
  actions: { gap: P.buttonGap },
});
