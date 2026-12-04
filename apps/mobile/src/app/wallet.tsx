import { formatPrice, v2Colors, v2Opacity, v2Radii, v2Space, v2Wallet as W } from '@moment/shared';
import { useQuery } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, BottomSheet, EmptyState, ListCard, PageTitle, RadioRow, V2Text } from '@/components/v2';
import { useSession } from '@/features/auth/use-session';
import { AddMoneySheet, WithdrawSheet } from '@/features/wallet/components/money-sheets';
import { PERIODS, usePendingDeposits, useWalletBalance, useWalletTransactions, type Period, type WalletTransaction } from '@/features/wallet/queries';
import { api } from '@/lib/api';

const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'Asia/Karachi' });
const day = (iso: string) => DATE.format(new Date(iso));

const KIND: Record<WalletTransaction['type'], string> = {
  credit: 'Top-up',
  debit: 'Booking',
  refund_credit: 'Cancelled booking',
  promo: 'Credit',
  adjustment: 'Adjustment',
};

/**
 * Wallet (2014:2779): balance with Add money and Withdraw (both mocked), then
 * the transactions for a period ("Last 30 days ▾"). Booking rows show the
 * business and open the booking.
 */
export default function WalletScreen() {
  const insets = useSafeAreaInsets();
  const session = useSession();
  const balance = useWalletBalance();
  const [period, setPeriod] = useState<Period>('30d');
  const txs = useWalletTransactions(period, 50);
  const pending = usePendingDeposits();
  const [sheet, setSheet] = useState<'add' | 'withdraw' | 'period' | null>(null);

  const bookingIds = [...new Set((txs.data ?? []).map((t) => t.booking_id).filter((id): id is string => Boolean(id)))];
  const businesses = useQuery({
    queryKey: ['wallet-businesses', bookingIds.join(',')],
    queryFn: () => api.account.notifications.bookingBusinesses(bookingIds),
    enabled: bookingIds.length > 0,
    staleTime: 10 * 60 * 1000,
  });

  const periodLabel = PERIODS.find((p) => p.key === period)?.label ?? 'Last 30 days';

  if (session === null) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX }]}>
        <BackButton />
        <PageTitle title="Wallet" />
        <EmptyState title="Sign in to see your wallet" body="Refunds and top-ups land here." />
      </View>
    );
  }

  let list;
  if (txs.isPending) list = <ActivityIndicator color={v2Colors.dark} />;
  else if (txs.isError)
    list = <EmptyState title="Couldn’t load your transactions" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void txs.refetch() }} />;
  else if (txs.data.length === 0 && pending.length === 0)
    list = <EmptyState title="No transactions yet" body={`Nothing in ${periodLabel.toLowerCase()}. Payments, refunds and top-ups show here.`} />;
  else
    list = (
      <ListCard>
        {pending.map((d) => (
          <TxRow key={d.id} tile="+" title={d.description} subtitle={`${day(d.created_at)} · Pending`} amount={`+ ${formatPrice(d.amount)}`} muted />
        ))}
        {txs.data.map((tx) => {
          const business = tx.booking_id ? businesses.data?.[tx.booking_id] : undefined;
          return <TransactionRow key={tx.id} tx={tx} business={business} />;
        })}
      </ListCard>
    );

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: insets.bottom + v2Space.screenBottom }}
        refreshControl={<RefreshControl refreshing={balance.isRefetching || txs.isRefetching} onRefresh={() => void Promise.all([balance.refetch(), txs.refetch()])} tintColor={v2Colors.dark} />}
        showsVerticalScrollIndicator={false}
      >
        <BackButton />
        <PageTitle title="Wallet" />
        <View style={styles.content}>
          <View style={styles.card}>
            <V2Text variant="body12Medium" color="mutedOnDark">
              Available balance
            </V2Text>
            {balance.isError ? (
              <Pressable onPress={() => void balance.refetch()} accessibilityRole="button">
                <V2Text variant="body15Bold" color="textOnDark">
                  Couldn’t load your balance. Tap to try again
                </V2Text>
              </Pressable>
            ) : (
              <V2Text variant="h1" color="lime" numberOfLines={1} adjustsFontSizeToFit>
                {balance.data == null ? '…' : formatPrice(balance.data)}
              </V2Text>
            )}
            <View style={styles.actions}>
              <Pressable onPress={() => setSheet('add')} accessibilityRole="button" style={({ pressed }) => [styles.action, styles.actionLime, pressed && styles.pressed]}>
                <V2Text variant="body14Bold" color="dark">
                  Add money
                </V2Text>
              </Pressable>
              <Pressable onPress={() => setSheet('withdraw')} accessibilityRole="button" style={({ pressed }) => [styles.action, styles.actionRaised, pressed && styles.pressed]}>
                <V2Text variant="body14Bold" color="textOnDark">
                  Withdraw
                </V2Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.titleRow}>
            <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
              Transactions
            </V2Text>
            <Pressable
              onPress={() => setSheet('period')}
              accessibilityRole="button"
              accessibilityLabel={`Showing ${periodLabel}. Change period`}
              style={({ pressed }) => [styles.period, pressed && styles.pressed]}
            >
              <V2Text variant="body12Bold" color="dark">
                {`${periodLabel} ▾`}
              </V2Text>
            </Pressable>
          </View>
          {list}
        </View>
      </ScrollView>

      <AddMoneySheet visible={sheet === 'add'} onClose={() => setSheet(null)} />
      <WithdrawSheet visible={sheet === 'withdraw'} balance={balance.data ?? 0} onClose={() => setSheet(null)} />
      <BottomSheet visible={sheet === 'period'} onRequestClose={() => setSheet(null)} title="Show transactions from">
        <View style={styles.periods}>
          {PERIODS.map((p) => (
            <RadioRow
              key={p.key}
              title={p.label}
              selected={p.key === period}
              onPress={() => {
                setPeriod(p.key);
                setSheet(null);
              }}
            />
          ))}
        </View>
      </BottomSheet>
    </View>
  );
}

function TransactionRow({ tx, business }: { tx: WalletTransaction; business?: { name: string; logo_url: string | null } }) {
  const credit = tx.amount > 0;
  const amount = `${credit ? '+' : '-'} ${formatPrice(Math.abs(tx.amount), { currency: tx.currency })}`;
  const description = tx.description?.replace(/^Refund:\s*/, '') ?? '';
  let title = tx.description || KIND[tx.type];
  let subtitle = `${day(tx.created_at)} · ${KIND[tx.type]}`;
  if (business && tx.type === 'debit') {
    title = business.name;
    subtitle = `${day(tx.created_at)} · ${description || KIND.debit}`;
  } else if (business && tx.type === 'refund_credit') {
    title = `Refund · ${business.name}`;
  } else if (tx.type === 'credit') {
    title = tx.description?.replace(/^Deposit from/, 'Added from') || 'Top-up';
    subtitle = day(tx.created_at);
  }
  const logo = api.media.url(business?.logo_url ?? null);
  return (
    <TxRow
      tile={credit ? '+' : 'Rs'}
      logo={tx.type === 'debit' ? logo : null}
      title={title}
      subtitle={subtitle}
      amount={amount}
      credit={credit}
      onPress={tx.booking_id ? () => router.push({ pathname: '/reservation/[id]', params: { id: tx.booking_id! } }) : undefined}
    />
  );
}

function TxRow({
  tile,
  logo,
  title,
  subtitle,
  amount,
  credit,
  muted,
  onPress,
}: {
  tile: string;
  logo?: string | null;
  title: string;
  subtitle: string;
  amount: string;
  credit?: boolean;
  muted?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${title}, ${subtitle}, ${amount}`}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {logo ? (
        <Image source={logo} style={styles.tile} contentFit="cover" />
      ) : (
        <View style={[styles.tile, { backgroundColor: tile === '+' ? v2Colors.limeSoft : v2Colors.bg }]}>
          <V2Text variant={tile === '+' ? 'h3' : 'body14Bold'} color="dark">
            {tile}
          </V2Text>
        </View>
      )}
      <View style={styles.flex}>
        <V2Text variant="body14Bold" color="dark" numberOfLines={1}>
          {title}
        </V2Text>
        <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
          {subtitle}
        </V2Text>
      </View>
      <V2Text variant="body14Bold" color={muted ? 'muted' : credit ? 'credit' : 'dark'}>
        {amount}
      </V2Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  pressed: { opacity: v2Opacity.pressed },
  flex: { flex: 1, gap: v2Space.lineGap },
  content: { gap: v2Space.stack },
  card: { gap: W.cardGap, padding: W.cardPadding, borderRadius: W.cardRadius, backgroundColor: v2Colors.dark },
  actions: { flexDirection: 'row', gap: W.actionsGap },
  action: { flex: 1, height: W.action, borderRadius: v2Radii.pill, alignItems: 'center', justifyContent: 'center' },
  actionLime: { backgroundColor: v2Colors.lime },
  actionRaised: { backgroundColor: v2Colors.darkRaised },
  titleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  period: { paddingHorizontal: W.periodX, paddingVertical: W.periodY, borderRadius: v2Radii.pill, backgroundColor: v2Colors.card },
  row: { flexDirection: 'row', alignItems: 'center', gap: v2Space.rowGap, paddingHorizontal: v2Space.rowX, paddingVertical: v2Space.rowY },
  tile: { width: W.tile, height: W.tile, borderRadius: W.tileRadius, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  periods: { gap: v2Space.stack },
});
