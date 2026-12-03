import { v2Colors, v2Onboarding as O, v2Radii, v2Shadows, v2Sizes, v2Space, type V2ColorToken } from '@moment/shared';
import { Image, type ImageSource } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { V2Text } from '@/components/v2';

// The floating-card illustrations of Onboarding 1 to 4 (2005:3040, 2005:3138,
// 2005:3200, 2005:3285). Drawn on a 428 x 400 canvas: x as in the frame, y =
// frame y - 140. `OnboardingCanvas` scales it to the screen.

const PEOPLE = {
  woman: require('../../../assets/v2/people/person-woman-smiling.png'),
  man: require('../../../assets/v2/people/person-man-red-headwear.png'),
  usman: require('../../../assets/v2/people/person-usman.png'),
  sana: require('../../../assets/v2/people/person-sana.png'),
  bilal: require('../../../assets/v2/people/person-bilal.png'),
};
const PHOTOS = {
  salon: require('../../../assets/v2/onboarding/slide1-photo-glow-studio-salon.jpg'),
  haircut: require('../../../assets/v2/onboarding/slide1-photo-haircut.png'),
  facial: require('../../../assets/v2/onboarding/slide2-photo-shop-facial.jpg'),
  cooking: require('../../../assets/v2/onboarding/slide2-photo-solo-pro-cooking.jpg'),
  fairyMeadows: require('../../../assets/v2/onboarding/slide4-photo-fairy-meadows.jpg'),
  gwadar: require('../../../assets/v2/onboarding/slide4-photo-gwadar-coast.jpg'),
  lahore: require('../../../assets/v2/onboarding/slide4-photo-old-lahore.jpg'),
};
const ORBIT_OUTER = require('../../../assets/v2/onboarding/orbit-outer-380x340.png');
const ORBIT_INNER = require('../../../assets/v2/onboarding/orbit-inner-250x220.png');

/** Scales the 428 x 400 canvas by `scale`, keeping it centred. */
export function OnboardingCanvas({ scale, children }: { scale: number; children: ReactNode }) {
  return (
    <View style={{ width: O.canvasWidth * scale, height: O.canvasHeight * scale, alignSelf: 'center' }} accessible={false} importantForAccessibility="no-hide-descendants">
      <View style={[styles.canvas, { transform: [{ scale }] }]}>
        <Image source={ORBIT_OUTER} style={[styles.abs, { left: 24, top: 40, width: 380, height: 340 }]} contentFit="contain" />
        <Image source={ORBIT_INNER} style={[styles.abs, { left: 89, top: 100, width: 250, height: 220 }]} contentFit="contain" />
        {children}
      </View>
    </View>
  );
}

// ---- Building blocks -------------------------------------------------------

const at = (left: number, top: number, extra?: ViewStyle): StyleProp<ViewStyle> => [styles.abs, { left, top }, extra];

function Card({ left, top, width, dark, style, children }: { left: number; top: number; width?: number; dark?: boolean; style?: ViewStyle; children: ReactNode }) {
  return <View style={[at(left, top), styles.card, { width, backgroundColor: v2Colors[dark ? 'dark' : 'card'] }, style]}>{children}</View>;
}

function Dot({ left, top, size, color }: { left: number; top: number; size: number; color: V2ColorToken }) {
  return <View style={at(left, top, { width: size, height: size, borderRadius: size / 2, backgroundColor: v2Colors[color] })} />;
}

function RingAvatar({ left, top, size, source, border = 3 }: { left: number; top: number; size: number; source: ImageSource; border?: number }) {
  return (
    <View style={at(left, top, { width: size, height: size, borderRadius: size / 2, borderWidth: border, ...styles.ring })}>
      <Image source={source} style={styles.round} contentFit="cover" />
    </View>
  );
}

function Pill({ label, fill, text, style }: { label: string; fill: V2ColorToken; text: V2ColorToken; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.pill, { backgroundColor: v2Colors[fill] }, style]}>
      <V2Text variant="body12Bold" color={text}>
        {label}
      </V2Text>
    </View>
  );
}

function Star({ size }: { size: number }) {
  return <Icon name="v2-star-solid" size={size} v2Color="orange" />;
}

// ---- Slide 1: Book trusted local services ----------------------------------

const PROS = [
  { name: 'Glow Studio Salon', line: 'Haircut · from Rs 2,500', rating: '4.8', photo: PHOTOS.salon, square: true },
  { name: 'Usman T.', line: 'Math tutor · Rs 1,800/hr', rating: '4.9', photo: PEOPLE.usman },
  { name: 'Sana M.', line: 'Yoga coach · Rs 2,000', rating: '4.9', photo: PEOPLE.sana },
  { name: 'Bilal A.', line: 'Electrician · Rs 1,200', rating: '4.7', photo: PEOPLE.bilal },
];

function SlideBook() {
  return (
    <>
      <Card left={158} top={66} width={248} style={styles.prosCard}>
        {PROS.map((p) => (
          <View key={p.name} style={styles.proRow}>
            <Image source={p.photo} style={[styles.proPhoto, { borderRadius: p.square ? O.rowPhotoRadius : O.rowPhoto / 2 }]} contentFit="cover" />
            <View style={styles.proText}>
              <V2Text variant="body14Bold" color="dark" numberOfLines={1}>
                {p.name}
              </V2Text>
              <V2Text variant="body12Medium" color="muted" numberOfLines={1}>
                {p.line}
              </V2Text>
            </View>
            <View style={styles.rating}>
              <Star size={O.star} />
              <V2Text variant="body12Bold" color="dark">
                {p.rating}
              </V2Text>
            </View>
          </View>
        ))}
      </Card>
      <Card left={24} top={10} width={150} style={styles.bookingCard}>
        <Image source={PHOTOS.haircut} style={styles.bookingPhoto} contentFit="cover" />
        <V2Text variant="body14Bold" color="dark" numberOfLines={1}>
          Haircut and beard
        </V2Text>
        <View style={styles.pillRow}>
          <Pill label="Sat 24" fill="dark" text="lime" />
          <Pill label="3:00 PM" fill="limeSoft" text="dark" />
        </View>
      </Card>
      <RingAvatar left={44} top={280} size={46} source={PEOPLE.woman} />
      <RingAvatar left={360} top={30} size={36} source={PEOPLE.man} />
      <Dot left={370} top={330} size={14} color="lime" />
      <Dot left={60} top={210} size={8} color="dark" />
      <Dot left={330} top={380} size={8} color="mutedOnDark" />
      <View style={at(96, 330, styles.confirmed)}>
        <View style={styles.tick}>
          <V2Text variant="body12Bold" color="dark">
            ✓
          </V2Text>
        </View>
        <V2Text variant="body14Bold" color="textOnDark">
          Booking confirmed
        </V2Text>
      </View>
    </>
  );
}

// ---- Slide 2: Shops and solo pros, side by side ----------------------------

function SlideCompare() {
  return (
    <>
      <View style={[at(41, 96.9), styles.tile, { transform: [{ rotate: `${O.tilt}deg` }] }]}>
        <Image source={PHOTOS.facial} style={styles.tileImage} contentFit="cover" />
      </View>
      <View style={[at(277.9, 67.6), styles.tile, { transform: [{ rotate: `-${O.tilt}deg` }] }]}>
        <Image source={PHOTOS.cooking} style={styles.tileImage} contentFit="cover" />
      </View>
      <View style={[at(139, 56), styles.centerTile]}>
        <Image source={PEOPLE.woman} style={styles.fill} contentFit="cover" />
      </View>
      <RingAvatar left={190} top={236} size={48} source={PEOPLE.sana} />
      <View style={[at(40, 280), styles.chip, styles.chipRow, { backgroundColor: v2Colors.card }]}>
        <Star size={O.starLg} />
        <V2Text variant="body12Bold" color="dark">
          4.9 · 212 reviews
        </V2Text>
      </View>
      <View style={[at(262, 290), styles.chip, { backgroundColor: v2Colors.dark }]}>
        <V2Text variant="body12Bold" color="lime">
          From Rs 2,500
        </V2Text>
      </View>
      <Pill label="Shop" fill="dark" text="lime" style={at(70, 20)} />
      <Pill label="Solo pro" fill="lime" text="dark" style={at(290, 10)} />
      <Dot left={48} top={360} size={12} color="lime" />
      <Dot left={374} top={240} size={8} color="dark" />
    </>
  );
}

// ---- Slide 3: Plan it together ---------------------------------------------

const POLL = [
  { label: 'Fairy Meadows trek', votes: '6 votes', share: 0.75, lead: true },
  { label: 'Lahore food walk', votes: '4 votes', share: 0.45 },
  { label: 'Spa day', votes: '2 votes', share: 0.25 },
];

function SlidePlan() {
  return (
    <>
      <Card left={104} top={36} width={240} style={styles.pollCard}>
        <V2Text variant="body15Bold" color="dark">
          Where this weekend?
        </V2Text>
        {POLL.map((o) => (
          <View key={o.label} style={styles.pollOption}>
            <View style={styles.pollLabel}>
              <V2Text variant="body12Medium" color="dark">
                {o.label}
              </V2Text>
              <V2Text variant="body12Bold" color={o.lead ? 'dark' : 'muted'}>
                {o.votes}
              </V2Text>
            </View>
            <View style={styles.track}>
              <View style={[styles.bar, { width: `${o.share * 100}%`, backgroundColor: v2Colors[o.lead ? 'lime' : 'mutedOnDark'] }]} />
            </View>
          </View>
        ))}
        <View style={styles.stack}>
          {[PEOPLE.usman, PEOPLE.sana, PEOPLE.man, PEOPLE.woman].map((src, i) => (
            <View key={i} style={[styles.stackAvatar, i > 0 && styles.stackOverlap]}>
              <Image source={src} style={styles.round} contentFit="cover" />
            </View>
          ))}
        </View>
      </Card>
      <Card left={30} top={260} width={176} dark style={styles.splitCard}>
        <V2Text variant="body12Medium" color="mutedOnDark">
          Split the cost
        </V2Text>
        <V2Text variant="body16Bold" color="lime">
          Rs 4,500 each
        </V2Text>
        <V2Text variant="body12Medium" color="mutedOnDark">
          4 people · Rs 18,000
        </V2Text>
      </Card>
      <Card left={236} top={280} width={160} style={styles.checkCard}>
        <View style={styles.checkRow}>
          <View style={[styles.checkBox, styles.checkOn]}>
            <V2Text variant="body12Bold" color="dark">
              ✓
            </V2Text>
          </View>
          <V2Text variant="body12Bold" color="muted">
            Book jeeps
          </V2Text>
        </View>
        <View style={styles.checkRow}>
          <View style={[styles.checkBox, styles.checkOff]} />
          <V2Text variant="body12Bold" color="dark">
            Pack jackets
          </V2Text>
        </View>
      </Card>
      <RingAvatar left={40} top={50} size={40} source={PEOPLE.man} />
      <RingAvatar left={362} top={160} size={36} source={PEOPLE.bilal} />
      <Dot left={370} top={60} size={12} color="lime" />
      <Dot left={90} top={380} size={8} color="dark" />
    </>
  );
}

// ---- Slide 4: Join a Group Trip --------------------------------------------

const TRIPS = [
  { left: 52, top: 40, title: 'Fairy Meadows trek', line: '3 days · Rs 18,000', pill: '8 seats left', photo: PHOTOS.fairyMeadows },
  { left: 28, top: 144, title: 'Gwadar coast road trip', line: '4 days · Rs 26,000', pill: 'Filling fast', photo: PHOTOS.gwadar, dark: true },
  { left: 52, top: 248, title: 'Old Lahore heritage walk', line: '1 day · Rs 1,500', pill: '12 seats left', photo: PHOTOS.lahore },
];

function SlideTrips() {
  return (
    <>
      {TRIPS.map((t) => (
        <Card key={t.title} left={t.left} top={t.top} width={348} dark={t.dark} style={styles.tripCard}>
          <Image source={t.photo} style={styles.tripPhoto} contentFit="cover" />
          <View style={styles.tripText}>
            <V2Text variant="body14Bold" color={t.dark ? 'textOnDark' : 'dark'} numberOfLines={1}>
              {t.title}
            </V2Text>
            <V2Text variant="body12Medium" color={t.dark ? 'mutedOnDark' : 'muted'} numberOfLines={1}>
              {t.line}
            </V2Text>
            <Pill label={t.pill} fill={t.dark ? 'lime' : 'limeSoft'} text="dark" />
          </View>
          <View style={[styles.heart, { backgroundColor: v2Colors[t.dark ? 'lime' : 'bg'] }]}>
            <Icon name="heart-outline" size={O.heartIcon} v2Color="dark" />
          </View>
        </Card>
      ))}
      <View style={[at(250, 0), styles.chip, styles.verified]}>
        <View style={styles.verifiedDot} />
        <V2Text variant="body12Bold" color="dark">
          Verified guide
        </V2Text>
      </View>
      <RingAvatar left={350} top={330} size={40} source={PEOPLE.man} />
      <Dot left={46} top={360} size={12} color="lime" />
      <Dot left={40} top={10} size={8} color="dark" />
    </>
  );
}

export const ILLUSTRATIONS = { book: SlideBook, compare: SlideCompare, plan: SlidePlan, trips: SlideTrips } as const;

const styles = StyleSheet.create({
  canvas: { width: O.canvasWidth, height: O.canvasHeight, transformOrigin: 'top left' },
  abs: { position: 'absolute' },
  fill: { flex: 1 },
  round: { flex: 1, borderRadius: v2Radii.round },
  card: { borderRadius: O.cardRadius, ...v2Shadows.float },
  ring: { borderColor: v2Colors.card, backgroundColor: v2Colors.card, ...v2Shadows.avatar },
  pill: { alignSelf: 'flex-start', paddingHorizontal: v2Space.pillX, paddingVertical: v2Space.pillY, borderRadius: v2Radii.pill },
  pillRow: { flexDirection: 'row', gap: v2Space.photoTextGap },
  // Slide 1
  prosCard: { padding: O.cardPadding, gap: v2Space.photoTextGap },
  proRow: { flexDirection: 'row', alignItems: 'center', gap: v2Space.fieldIconGap, padding: O.rowPadding },
  proPhoto: { width: O.rowPhoto, height: O.rowPhoto },
  proText: { flex: 1 },
  rating: { flexDirection: 'row', alignItems: 'center', gap: v2Space.lineGap },
  bookingCard: { padding: O.cardPadding, gap: O.cardPadding },
  bookingPhoto: { height: 84, borderRadius: O.photoRadius },
  confirmed: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: O.cardPadding,
    paddingHorizontal: v2Space.rowGap,
    paddingVertical: v2Space.rowY,
    borderRadius: O.confirmedRadius,
    backgroundColor: v2Colors.dark,
    ...v2Shadows.float,
  },
  tick: { width: O.tickCircle, height: O.tickCircle, borderRadius: O.tickCircle / 2, backgroundColor: v2Colors.lime, alignItems: 'center', justifyContent: 'center' },
  // Slide 2
  tile: { width: 110, height: 150, borderRadius: O.tileRadius, backgroundColor: v2Colors.card, ...v2Shadows.avatar },
  tileImage: { flex: 1, borderRadius: O.tileRadius },
  centerTile: {
    width: 150,
    height: 200,
    borderRadius: O.centerTileRadius,
    borderWidth: O.centerTileBorder,
    borderColor: v2Colors.lime,
    overflow: 'hidden',
    backgroundColor: v2Colors.card,
    ...v2Shadows.avatar,
  },
  chip: { paddingHorizontal: v2Space.pillX, paddingVertical: O.cardPadding, borderRadius: O.chipRadius, ...v2Shadows.float },
  chipRow: { flexDirection: 'row', alignItems: 'center', gap: O.rowPadding },
  // Slide 3
  pollCard: { padding: v2Space.optionX, gap: v2Space.fieldIconGap },
  pollOption: { gap: v2Space.photoTextGap },
  pollLabel: { flexDirection: 'row', justifyContent: 'space-between' },
  track: { height: O.bar, borderRadius: O.bar / 2, backgroundColor: v2Colors.bg },
  bar: { height: O.bar, borderRadius: O.bar / 2 },
  stack: { flexDirection: 'row' },
  stackAvatar: { width: O.stackAvatar, height: O.stackAvatar, borderRadius: O.stackAvatar / 2, borderWidth: v2Sizes.avatarBorder, borderColor: v2Colors.card, backgroundColor: v2Colors.card },
  stackOverlap: { marginLeft: -O.stackOverlap },
  splitCard: { paddingHorizontal: v2Space.optionX, paddingVertical: v2Space.optionY, gap: v2Space.photoTextGap },
  checkCard: { padding: v2Space.optionY, gap: O.cardPadding },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: O.cardPadding },
  checkBox: { width: O.checkBox, height: O.checkBox, borderRadius: O.checkBoxRadius, alignItems: 'center', justifyContent: 'center' },
  checkOn: { backgroundColor: v2Colors.lime },
  checkOff: { borderWidth: v2Sizes.border, borderColor: v2Colors.checkBorder },
  // Slide 4
  tripCard: { height: 100, flexDirection: 'row', alignItems: 'center', padding: O.cardPadding, gap: v2Space.rowGap },
  tripPhoto: { width: O.tripPhoto, height: O.tripPhoto, borderRadius: O.tripPhotoRadius },
  tripText: { flex: 1, gap: v2Space.lineGap },
  heart: { width: O.heart, height: O.heart, borderRadius: O.heart / 2, alignItems: 'center', justifyContent: 'center' },
  verified: { flexDirection: 'row', alignItems: 'center', gap: O.rowPadding, paddingVertical: O.rowPadding, backgroundColor: v2Colors.card },
  verifiedDot: { width: O.dot, height: O.dot, borderRadius: O.dot / 2, backgroundColor: v2Colors.lime },
});
