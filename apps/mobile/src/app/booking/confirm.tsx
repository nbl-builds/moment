import { BOOKING_CHARGES, CANCELLATION_POLICIES, formatDistanceKm, formatPkPhone, formatPrice, priceBreakdown, refundNote, toLocalDate, v2Booking, v2Colors, v2Radii, v2Sizes, v2Space, type CancellationPolicyKey } from '@moment/shared';
import { useQueryClient } from '@tanstack/react-query';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { BackButton, MessageScreen, PageTitle, StickyActionBar, V2Text } from '@/components/v2';
import { useLoginSheet } from '@/features/auth/login-sheet-provider';
import { useMyProfile, useSession } from '@/features/auth/use-session';
import { AddressSheet } from '@/features/booking/components/address-sheet';
import { BookingConfirmed, type ConfirmedInfo } from '@/features/booking/components/booking-confirmed';
import {
  BusinessBanner,
  CardText,
  CouponBanner,
  InfoBoxes,
  NeededRow,
  PayTile,
  PriceDivider,
  PriceLine,
  SectionCard,
  ServiceLine,
} from '@/features/booking/components/confirm-parts';
import { CouponSheet, type CouponStatus } from '@/features/booking/components/coupon-sheet';
import { DateSheet } from '@/features/booking/components/date-sheet';
import { GuestsSheet } from '@/features/booking/components/guests-sheet';
import { NotesSheet } from '@/features/booking/components/notes-sheet';
import { PaymentSheet } from '@/features/booking/components/payment-sheet';
import { PhoneSheet } from '@/features/booking/components/phone-sheet';
import { TimeSheet, type StaffInfo } from '@/features/booking/components/time-sheet';
import { toDraftVisit, type ChainedVisit } from '@/features/booking/chain';
import { checkoutError, checkoutTotal, submitCheckout } from '@/features/booking/checkout';
import { bookingDraft, guestCount, guestsLabel, needsAddress, useBookingDraft, type BookingDraft } from '@/features/booking/draft';
import { clock, shortDay, visitLength } from '@/features/booking/format';
import { chosenPayOption, payKindLabel, usePayOptions } from '@/features/booking/payment';
import { firstVisit, useListing, useQuote } from '@/features/booking/queries';
import { serviceCart } from '@/features/business/cart';
import { HOME_VISIT_LABEL, serviceAreaText, serviceDuration } from '@/features/business/labels';
import { useBusiness, useBusinessLocation } from '@/features/business/queries';
import { ratingText } from '@/features/discovery/labels';
import { useAutoApplyCoupon } from '@/features/offers/use-auto-coupon';
import { api } from '@/lib/api';

type SheetName = 'date' | 'time' | 'guests' | 'notes' | 'payment' | 'coupon' | 'phone' | 'address';

/**
 * Confirm booking (App Design 2 1993:3570, full scroll 1993:3434) with the
 * dark "Confirm and pay" bar, then Booking confirmed (1994:4521) in place.
 * Prices come from the server quote; payments are mocked (features/booking/mock.ts).
 */
export default function ConfirmBookingScreen() {
  const draft = useBookingDraft();
  // The draft is cleared on success; Booking confirmed keeps its own copy.
  const [confirmed, setConfirmed] = useState<ConfirmedInfo | null>(null);

  if (confirmed) {
    return (
      <BookingConfirmed
        info={confirmed}
        onViewBooking={() => confirmed.bookingId && router.replace({ pathname: '/reservation/[id]', params: { id: confirmed.bookingId } })}
        onDone={() => {
          if (router.canDismiss()) router.dismissAll();
          router.navigate('/bookings');
        }}
      />
    );
  }
  if (!draft) return <MessageScreen title="Nothing to confirm" body="Pick a service first." />;
  return <Confirm draft={draft} onConfirmed={setConfirmed} />;
}

function Confirm({ draft, onConfirmed }: { draft: BookingDraft; onConfirmed: (info: ConfirmedInfo) => void }) {
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const session = useSession();
  const me = useMyProfile();
  const { openLoginSheet } = useLoginSheet();
  const { item } = draft;

  const business = useBusiness(item.businessId);
  const location = useBusinessLocation(item.businessId);
  const policyListing = useListing(item.kind === 'services' ? item.services[0]?.listingId : item.kind === 'slot' ? item.listingId : undefined);
  const quote = useQuote(draft);
  // A coupon saved on Offers is pre-applied; dropped quietly if this booking doesn't qualify.
  useAutoApplyCoupon(draft, quote.isFetching || quote.isPlaceholderData ? undefined : quote.data?.couponError);

  const [sheet, setSheet] = useState<SheetName | null>(null);
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [findingTime, setFindingTime] = useState(item.kind === 'services' && !item.visit);

  // A new cart starts on the first free visit; Change picks another.
  const serviceIds = item.kind === 'services' ? item.services.map((s) => s.listingId) : [];
  const needsVisit = item.kind === 'services' && !item.visit;
  const serviceKey = serviceIds.join(',');
  useEffect(() => {
    if (!needsVisit) return;
    let active = true;
    firstVisit(serviceKey.split(','))
      .then((v) => {
        if (!active) return;
        const current = bookingDraft.get();
        if (v && current?.item.kind === 'services') bookingDraft.update({ item: { ...current.item, visit: toDraftVisit(v, serviceKey.split(',')) } });
      })
      .catch(() => undefined)
      .finally(() => active && setFindingTime(false));
    return () => {
      active = false;
    };
  }, [needsVisit, serviceKey]);

  // The cart keeps the picked time, so it waits there if this checkout isn't finished (Cart 1995:3492).
  const cartBusinessId = item.kind === 'services' ? item.businessId : null;
  const cartVisit = item.kind === 'services' ? item.visit : null;
  useEffect(() => {
    if (cartBusinessId) serviceCart.saveVisit(cartBusinessId, serviceKey.split(','), cartVisit);
  }, [cartBusinessId, serviceKey, cartVisit]);

  const signedIn = Boolean(session);
  const phone = me.data?.private?.phone ?? null;
  const avatar = me.data?.profile.avatar_url ?? null;
  const phoneDone = signedIn && Boolean(phone);
  const photoDone = signedIn && Boolean(avatar);
  const [askedForDetails] = useState(() => !(phoneDone && photoDone));

  const biz = business.data;
  const staff = new Map<string, StaffInfo>((biz?.staff ?? []).map((s) => [s.id, { name: s.display_name, avatarUrl: s.avatar_url }]));
  const visitMinutes = item.kind === 'services' ? item.services.reduce((sum, s) => sum + s.durationMinutes, 0) : 0;
  const homeVisit = needsAddress(item);
  const primaryLocation = biz?.locations.find((l) => l.is_primary) ?? biz?.locations[0];
  const baseArea = primaryLocation?.area ?? null;
  const radiusText = biz && !(biz.service_areas ?? []).length ? serviceAreaText(biz, baseArea) : null;

  const q = quote.data;
  const couponOk = Boolean(q && !q.couponError);
  const discount = q ? q.offerDiscount + (couponOk ? q.discount : 0) : 0;
  const total = q ? checkoutTotal(q.subtotal, discount) : null;
  const prices = q ? priceBreakdown(q.subtotal, discount) : null;

  const pay = usePayOptions(total);
  const payOption = chosenPayOption(draft, pay.options);
  // Group plan bookings: nobody pays here; each person pays their share on Split payment.
  const group = draft.groupPlan;

  const coupon: CouponStatus = !draft.couponCode
    ? { kind: 'none' }
    : quote.isFetching && q?.couponError === undefined
      ? { kind: 'checking' }
      : q?.couponError
        ? { kind: 'invalid', reason: q.couponError }
        : { kind: 'applied', saving: q?.discount ?? 0 };

  // Why Confirm and pay is off, in the order the user can fix things.
  const blocker = !signedIn
    ? null
    : item.kind === 'services' && !item.visit
      ? findingTime
        ? 'Finding the first free time…'
        : 'Pick a date and time.'
      : homeVisit && !draft.address
        ? 'Add your address.'
        : !phoneDone
          ? 'Add your phone number.'
          : !photoDone
            ? 'Add a profile photo.'
            : coupon.kind === 'invalid'
              ? 'Change or remove the coupon.'
              : !group && (!payOption || payOption.disabled)
                ? 'Choose how to pay.'
                : total === null
                  ? 'Loading prices…'
                  : null;

  const askToSignIn = () => openLoginSheet({ reason: 'book', returnTo: '/booking/confirm' });

  const pickPhoto = async () => {
    if (!signedIn) return askToSignIn();
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7, allowsEditing: true, aspect: [1, 1] });
    const asset = result.canceled ? null : result.assets[0];
    if (!asset) return;
    setUploading(true);
    try {
      const mimeType = asset.mimeType ?? 'image/jpeg';
      const body = await new File(asset.uri).arrayBuffer();
      await api.profile.uploadAvatar({ body, contentType: mimeType, extension: mimeType.split('/')[1]?.replace('jpeg', 'jpg') ?? 'jpg' });
      await queryClient.invalidateQueries({ queryKey: ['me'] });
      showToast('Profile photo added');
    } catch (e) {
      Alert.alert('Couldn’t add the photo', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const confirmAndPay = async () => {
    if (!signedIn) return askToSignIn();
    if (blocker || total === null || submitting || (!payOption && !group)) return;
    setSubmitting(true);
    try {
      const result = await submitCheckout(payOption ? { ...draft, paymentMethod: payOption.kind, paymentMethodId: payOption.savedId } : draft, total, phone);
      if (result.groupPlan) {
        bookingDraft.clear();
        await queryClient.invalidateQueries({ queryKey: ['plans'] });
        void queryClient.invalidateQueries({ queryKey: ['bookings'] });
        showToast(result.kind === 'request' ? 'Requested for the group. Everyone can pay their share now.' : 'Booked for the group. Everyone pays their share now.');
        router.replace({ pathname: '/group/[id]/split/[planId]', params: { id: result.groupPlan.groupId, planId: result.groupPlan.planId } });
        return;
      }
      if (item.kind === 'services') serviceCart.clear(item.businessId);
      await queryClient.invalidateQueries({ queryKey: ['bookings'] });
      onConfirmed({
        kind: result.kind,
        businessName: biz?.name ?? 'Your provider',
        logoUrl: biz?.logo_url ?? null,
        homeVisit,
        code: result.code,
        bookingId: result.bookingIds[0] ?? null,
        startsAt: startsAt ?? null,
        endsAt: endsAt ?? null,
        extra:
          item.kind === 'slot'
            ? { label: 'Guests', value: `${guestCount(draft.guests)} guest${guestCount(draft.guests) === 1 ? '' : 's'}` }
            : item.kind === 'services'
              ? { label: 'Length', value: visitLength(visitMinutes) }
              : null,
        plan: item.kind === 'membership' ? { name: item.name, period: item.period } : null,
        payLabel: payKindLabel(payOption),
        total,
        title: item.kind === 'services' ? item.services.map((s) => s.title).join(' + ') : item.kind === 'slot' ? item.title : item.name,
        location: homeVisit && draft.address ? `${draft.address.address}, ${draft.address.area}` : primaryLocation ? [primaryLocation.area, primaryLocation.city].filter(Boolean).join(', ') : null,
      });
      bookingDraft.clear();
    } catch (e) {
      const err = checkoutError(e, item.kind);
      queryClient.invalidateQueries({ queryKey: ['booking'] });
      Alert.alert(
        item.kind === 'membership' ? 'Couldn’t join' : 'Couldn’t book',
        err.message,
        err.repick
          ? [
              { text: 'Cancel', style: 'cancel' },
              {
                text: item.kind === 'services' ? 'Pick another time' : 'Pick another session',
                onPress: () => (item.kind === 'services' ? setSheet('date') : router.back()),
              },
            ]
          : undefined,
      );
    } finally {
      setSubmitting(false);
    }
  };

  const saveVisit = (v: ChainedVisit) => {
    if (item.kind !== 'services') return;
    bookingDraft.update({ item: { ...item, visit: toDraftVisit(v, serviceIds) } });
    setSheet(null);
  };

  const policy = (policyListing.data?.cancellation_policy ?? null) as CancellationPolicyKey | null;
  const startsAt = item.kind === 'services' ? item.visit?.startsAt : item.kind === 'slot' ? item.startsAt : undefined;
  const endsAt = item.kind === 'services' ? item.visit?.endsAt : item.kind === 'slot' ? item.endsAt : undefined;
  const distance = location.distanceKm !== null ? formatDistanceKm(location.distanceKm) : null;
  const firstName = biz?.name.split(' ')[0] ?? 'They';

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingBottom: insets.bottom + v2Sizes.stickyBarSpace + v2Space.stack }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.page}>
          <BackButton />
          <PageTitle title="Confirm booking" />
          <View style={styles.cards}>
            {biz ? (
              <BusinessBanner
                name={biz.name}
                logoUrl={biz.logo_url}
                subtitle={[homeVisit ? 'Comes to you' : primaryLocation?.area, distance].filter(Boolean).join(' · ')}
                rating={ratingText(biz.rating_avg)}
              />
            ) : (
              <View style={styles.bizPlaceholder}>{business.isError ? (
                  <Pressable onPress={() => void business.refetch()} accessibilityRole="button" hitSlop={v2Space.stack}>
                    <V2Text variant="body14Medium" color="card" align="center">
                      Couldn’t load the business. Tap to try again.
                    </V2Text>
                  </Pressable>
                ) : (
                  <ActivityIndicator color={v2Colors.lime} />
                )}</View>
            )}

            {item.kind === 'services' && (
              <SectionCard title="Services" action={{ label: 'Edit', onPress: () => router.back(), accessibilityLabel: 'Edit services' }}>
                {item.services.map((s) => (
                  <ServiceLine
                    key={s.listingId}
                    title={s.title}
                    meta={[serviceDuration(s.durationMinutes), s.homeVisit ? HOME_VISIT_LABEL : null].filter(Boolean).join(' · ')}
                    price={formatPrice(s.price)}
                  />
                ))}
              </SectionCard>
            )}
            {item.kind === 'slot' && (
              <SectionCard title="Booking" action={{ label: 'Edit', onPress: () => router.back(), accessibilityLabel: 'Edit booking' }}>
                <ServiceLine title={item.private ? `Private group · ${item.title}` : item.title} meta={item.hostName ?? undefined} price={q ? formatPrice(q.subtotal) : undefined} />
              </SectionCard>
            )}
            {item.kind === 'membership' && (
              <SectionCard title="Membership">
                <ServiceLine title={item.name} meta={item.period} price={formatPrice(item.price)} />
              </SectionCard>
            )}

            {item.kind !== 'membership' && (
              <SectionCard
                title="Date and time"
                action={{
                  label: 'Change',
                  accessibilityLabel: 'Change date and time',
                  onPress: () => (item.kind === 'services' ? setSheet('date') : router.back()),
                }}
              >
                {startsAt && endsAt ? (
                  <InfoBoxes
                    items={[
                      { label: 'Date', value: shortDay(startsAt) },
                      { label: 'Start', value: clock(startsAt) },
                      { label: 'Ends', value: clock(endsAt) },
                    ]}
                  />
                ) : (
                  <CardText>{findingTime ? 'Finding the first free time…' : 'No free time in the next two weeks. Tap Change to pick a day.'}</CardText>
                )}
              </SectionCard>
            )}

            {homeVisit && (
              <SectionCard
                title="Your address"
                action={{ label: draft.address ? 'Change' : 'Add', onPress: () => setSheet('address'), accessibilityLabel: draft.address ? 'Change your address' : 'Add your address' }}
              >
                {draft.address ? (
                  <CardText color="dark">{`${draft.address.address}, ${draft.address.area}`}</CardText>
                ) : (
                  <CardText>
                    {`Where should ${firstName} come? ${biz?.service_areas?.length ? `They come to ${serviceAreaText(biz, baseArea)}.` : radiusText ? `They come to you ${radiusText}.` : ''}`.trim()}
                  </CardText>
                )}
              </SectionCard>
            )}

            {item.kind === 'slot' && (
              <SectionCard title="Guests" action={{ label: 'Edit', onPress: () => setSheet('guests'), accessibilityLabel: 'Edit guests' }}>
                <CardText>{guestsLabel(draft.guests)}</CardText>
              </SectionCard>
            )}

            {item.kind !== 'membership' && (
              <SectionCard title="Notes" action={{ label: draft.notes ? 'Edit' : 'Add', onPress: () => setSheet('notes'), accessibilityLabel: draft.notes ? 'Edit notes' : 'Add notes' }}>
                <CardText>{draft.notes || 'Anything the provider should know? (optional)'}</CardText>
              </SectionCard>
            )}

            {signedIn && (askedForDetails || !(phoneDone && photoDone)) && (
              <SectionCard title="Needed for this booking">
                <NeededRow
                  title="Phone number"
                  body={phoneDone && phone ? formatPkPhone(phone) : 'For updates about your booking'}
                  done={phoneDone}
                  onPress={() => setSheet('phone')}
                />
                <NeededRow title="Profile photo" body="So the provider knows who’s coming" done={photoDone} busy={uploading} onPress={() => void pickPhoto()} />
              </SectionCard>
            )}

            <SectionCard title="Price details">
              {q && prices ? (
                <>
                  <PriceLine label={itemsLabel(draft)} value={formatPrice(q.subtotal)} tone="dark" />
                  {q.offerDiscount > 0 ? <PriceLine label={q.offerLabel ?? 'Offer'} value={`- ${formatPrice(q.offerDiscount)}`} /> : null}
                  {prices.serviceFee > 0 ? <PriceLine label="Service fee" value={formatPrice(prices.serviceFee)} /> : null}
                  <PriceLine label={`Tax (${TAX_PERCENT}%)`} value={formatPrice(prices.tax)} />
                  {draft.couponCode && couponOk && q.discount > 0 ? <PriceLine label={`Coupon ${draft.couponCode}`} value={`- ${formatPrice(q.discount)}`} /> : null}
                  <PriceDivider />
                  <PriceLine label="Total" value={formatPrice(prices.total)} tone="total" />
                </>
              ) : quote.isError ? (
                <V2Text variant="body14Medium" color="orangeText">
                  Couldn’t load prices. Go back and try again.
                </V2Text>
              ) : (
                <ActivityIndicator color={v2Colors.dark} />
              )}
            </SectionCard>

            {group ? (
              <SectionCard title="Paying">
                <CardText>{`Split ${group.going} ways. Nobody pays now: after booking, everyone pays their own share on the plan, and seats are held until 9 PM tomorrow.`}</CardText>
              </SectionCard>
            ) : (
              <SectionCard title="Pay with" action={{ label: 'Change', onPress: () => (signedIn ? setSheet('payment') : askToSignIn()), accessibilityLabel: 'Change payment method' }}>
                {payOption ? (
                  <View style={styles.payRow}>
                    <PayTile label={payOption.tile} />
                    <V2Text variant="body14SemiBold" color="dark" style={styles.flex} numberOfLines={1}>
                      {payOption.title}
                    </V2Text>
                  </View>
                ) : (
                  <ActivityIndicator color={v2Colors.dark} />
                )}
              </SectionCard>
            )}

            {item.kind !== 'membership' &&
              (coupon.kind === 'none' ? (
                <CouponBanner text="Have a coupon?" action="Add" tone="card" onPress={() => setSheet('coupon')} />
              ) : coupon.kind === 'invalid' ? (
                <CouponBanner text={`${draft.couponCode}: ${coupon.reason}`} action="Change" tone="orangeSoft" onPress={() => setSheet('coupon')} />
              ) : (
                <CouponBanner
                  text={coupon.kind === 'checking' ? `Checking ${draft.couponCode}…` : `Coupon applied: ${draft.couponCode}`}
                  action="Remove"
                  onPress={() => bookingDraft.update({ couponCode: null })}
                />
              ))}

            <SectionCard title="Cancellation">
              <CardText>{cancellationText(item.kind, policy, startsAt)}</CardText>
            </SectionCard>
          </View>
        </View>
      </ScrollView>

      <StickyActionBar
        action={{
          label: !signedIn ? 'Log in to book' : group ? 'Book for the group' : 'Confirm and pay',
          onPress: () => void confirmAndPay(),
          loading: submitting,
          disabled: signedIn && Boolean(blocker),
        }}
      >
        <V2Text variant="body12Medium" color="mutedOnDark" numberOfLines={1} accessibilityLiveRegion="polite">
          {blocker ?? (group ? `Total, split ${group.going} ways` : 'Total')}
        </V2Text>
        <V2Text variant="body16Bold" color="textOnDark" numberOfLines={1}>
          {total !== null ? formatPrice(total) : '…'}
        </V2Text>
      </StickyActionBar>

      {item.kind === 'services' && (
        <>
          <DateSheet
            visible={sheet === 'date'}
            serviceIds={serviceIds}
            value={item.visit ? toLocalDate(item.visit.startsAt) : pickedDate}
            onSelect={(d) => {
              setPickedDate(d);
              setSheet('time');
            }}
            onClose={() => setSheet(null)}
          />
          <TimeSheet
            visible={sheet === 'time'}
            serviceIds={serviceIds}
            date={pickedDate}
            minutes={visitMinutes}
            staff={staff}
            value={item.visit?.startsAt ?? null}
            onSave={saveVisit}
            onClose={() => setSheet(null)}
          />
          {homeVisit && (
            <AddressSheet
              visible={sheet === 'address'}
              name={biz?.name ?? 'Your pro'}
              areas={biz?.service_areas ?? []}
              radiusText={radiusText}
              value={draft.address}
              onSave={(address) => {
                bookingDraft.update({ address });
                setSheet(null);
              }}
              onClose={() => setSheet(null)}
            />
          )}
        </>
      )}
      {item.kind === 'slot' && (
        <GuestsSheet
          visible={sheet === 'guests'}
          value={draft.guests}
          maxGuests={item.maxGuests}
          minGuests={item.private ? 1 : item.minGuests}
          onSave={(guests) => {
            bookingDraft.update({ guests });
            setSheet(null);
          }}
          onClose={() => setSheet(null)}
        />
      )}
      <NotesSheet
        visible={sheet === 'notes'}
        value={draft.notes}
        onSave={(notes) => {
          bookingDraft.update({ notes });
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />
      <PaymentSheet
        visible={sheet === 'payment'}
        options={pay.options}
        value={payOption?.id}
        total={total}
        onSelect={(o) => {
          bookingDraft.update({ paymentMethod: o.kind, paymentMethodId: o.savedId });
          setSheet(null);
        }}
        onAddCard={() => {
          setSheet(null);
          router.push('/payment-methods');
        }}
        onClose={() => setSheet(null)}
      />
      <CouponSheet
        visible={sheet === 'coupon'}
        businessId={item.businessId}
        value={draft.couponCode}
        status={coupon}
        onApply={(couponCode) => bookingDraft.update({ couponCode })}
        onClose={() => setSheet(null)}
      />
      <PhoneSheet visible={sheet === 'phone'} title={phoneDone ? 'Change phone number' : 'Add phone number'} onClose={() => setSheet(null)} />
    </View>
  );
}

const TAX_PERCENT = BOOKING_CHARGES.taxPercent;

/** "2 services", "4 guests", "Private group", "Membership". */
function itemsLabel(draft: BookingDraft): string {
  const { item } = draft;
  if (item.kind === 'services') return `${item.services.length} service${item.services.length === 1 ? '' : 's'}`;
  if (item.kind === 'membership') return 'Membership';
  if (item.private) return 'Private group';
  const n = guestCount(draft.guests);
  return `${n} guest${n === 1 ? '' : 's'}`;
}

function cancellationText(kind: BookingDraft['item']['kind'], policy: CancellationPolicyKey | null, startsAt: string | undefined) {
  if (kind === 'membership') return 'Cancel any time before your next billing date.';
  if (!policy) return 'Loading the cancellation policy…';
  if (!startsAt || policy === 'non_refundable') return CANCELLATION_POLICIES[policy].summary;
  return refundNote(policy, startsAt);
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  page: { paddingHorizontal: v2Space.screenX },
  cards: { gap: v2Space.stack },
  flex: { flex: 1 },
  bizPlaceholder: {
    height: v2Booking.bizLogo + v2Booking.bizPadding * 2,
    borderRadius: v2Radii.card,
    backgroundColor: v2Colors.dark,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payRow: { flexDirection: 'row', alignItems: 'center', gap: v2Space.rowGap },
});
