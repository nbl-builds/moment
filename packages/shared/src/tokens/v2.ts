/**
 * Mobile v2 design tokens (Figma "App Design 2", node 1952:2707; see
 * docs/MOMENT_MOBILE_PLAN.md section 3.1). They sit alongside the original
 * tokens, which the business portal and the old mobile screens still use:
 * do not change existing values in colors.ts or typography.ts for v2.
 */
import { palette } from './colors';
import { fontFamily, fontWeight, textStyles } from './typography';

/** v2 colour roles. Every value comes from a Figma paint style (named per entry). */
export const v2Colors = {
  /** Page background. Secondary / S Tint 6. */
  bg: palette.nearBlackTint6,
  /** Cards and sheets. White. */
  card: palette.white,
  /** Hero cards, primary buttons, active segments. Secondary / Secondary Color. */
  dark: palette.nearBlack,
  /** Actions, active states, text on dark buttons. Primary / Primary Color. */
  lime: palette.lime,
  /** Soft pills and tips. Primary / P Tint 5. */
  limeSoft: palette.limeTint5,
  /** Secondary text on light. Secondary / S Tint 2. */
  muted: palette.nearBlackTint2,
  /** Secondary text on dark. Secondary / S Tint 5. */
  mutedOnDark: palette.nearBlackTint5,
  /** Raised items on dark cards. Secondary / S Tint 1. */
  darkRaised: palette.nearBlackTint1,
  /** Warnings, unread dots, destructive. Third / Third Color. */
  orange: palette.orange,
  /** Pending status, error backgrounds. Third / T Tint 4. */
  orangeSoft: palette.orangeTint4,
  /** Destructive text. Third / T Shade 2. */
  orangeText: palette.orangeShade2,
  /** Main text on light. Base Color / Black. */
  text: palette.black,
  /** Text on dark. White. */
  textOnDark: palette.white,
  /** Placeholders and faint captions, inactive outline icons. Secondary / S Tint 3. */
  subtle: palette.nearBlackTint3,
  /** Inactive icons and labels on dark (Nav/Group Bar). Secondary / S Tint 4. */
  subtleOnDark: palette.nearBlackTint4,
  /** Square checkbox border. */
  checkBorder: palette.v2CheckBorder,
  /** Error border (OTP cells, fields). */
  errorBorder: palette.v2ErrorBorder,
  /** Disabled stepper button border. */
  disabledBorder: palette.v2DisabledBorder,
  /** Outlined social buttons (Login to book 2009:3958). */
  socialBorder: palette.v2SocialBorder,
  /** Dashed outline of the "New list" tile (Bucket List 1999:3162). */
  dashedBorder: palette.v2DashedBorder,
  /** Dashed outline of a taken time (Pick a time 1994:3820). */
  takenBorder: palette.v2TakenBorder,
  /** Outlined white buttons ("Join with invite code" 1979:4316, Decline 1979:4407). */
  outlineBorder: palette.v2OutlineBorder,
  /** Lines between rows in a white list card (Members 1976:4114). */
  rowDivider: palette.v2RowDivider,
  /** Disagree circles on the quiz's statement scale (1981:3663). */
  orangeRing: palette.v2DisagreeRing,
  /** Money in: refunds, top-ups (Wallet 2014:2834). */
  credit: palette.v2Credit,
} as const;

export type V2ColorToken = keyof typeof v2Colors;

type Weight = (typeof fontWeight)[keyof typeof fontWeight];
const style = (base: keyof typeof textStyles, weight: Weight) => ({ ...textStyles[base], fontWeight: weight });

/**
 * v2 text styles, named after the Figma styles used on App Design 2
 * ("Mobile Headings / Mobile H1", "Body Regular - 14 / Regular Medium", ...).
 * Sizes and line heights match `textStyles`; v2 fixes the weight per style.
 */
export const v2TextStyles = {
  h1: style('h1', fontWeight.bold), // 32 / 1.2
  h2: style('h2', fontWeight.bold), // 28 / 1.2
  h3: style('h3', fontWeight.bold), // 24 / 1.5
  h4: style('h4', fontWeight.bold), // 20 / 1.2
  /** Section titles on Groups ("Coming up", "Your groups" 1969:3843). */
  body18Bold: style('body18', fontWeight.bold),
  body16: style('body16', fontWeight.regular),
  body16Medium: style('body16', fontWeight.medium),
  body16SemiBold: style('body16', fontWeight.semibold),
  body16Bold: style('body16', fontWeight.bold),
  body15: style('body15', fontWeight.regular),
  body15Medium: style('body15', fontWeight.medium),
  body15SemiBold: style('body15', fontWeight.semibold),
  body15Bold: style('body15', fontWeight.bold),
  body14: style('body14', fontWeight.regular),
  body14Medium: style('body14', fontWeight.medium),
  body14SemiBold: style('body14', fontWeight.semibold),
  body14Bold: style('body14', fontWeight.bold),
  body12: style('body12', fontWeight.regular),
  body12Medium: style('body12', fontWeight.medium),
  body12SemiBold: style('body12', fontWeight.semibold),
  body12Bold: style('body12', fontWeight.bold),
  /** "+N" bubble on avatar stacks (Groups 1969:3912). */
  body10Bold: style('body10', fontWeight.bold),
} as const;

export type V2TextStyleToken = keyof typeof v2TextStyles;

/** Manrope font file for each weight used by v2 (as loaded by expo-google-fonts). */
export const v2FontFamilyByWeight: Record<Weight, string> = {
  [fontWeight.regular]: fontFamily.regular,
  [fontWeight.medium]: fontFamily.medium,
  [fontWeight.semibold]: fontFamily.semibold,
  [fontWeight.bold]: fontFamily.bold,
  [fontWeight.extrabold]: fontFamily.extrabold,
};

/**
 * v2 corner radii, read from App Design 2 (Payment methods 2015:2542, Confirm
 * booking 1993:3570, Booking details 1996:3401, Bookings empty 1995:3300,
 * Onboarding 1 2005:3040).
 */
export const v2Radii = {
  /** Small leading tiles in rows (VISA / JAZZ). */
  tileSm: 8,
  /** Inner info tiles (Date / Start / Ends), small bar buttons. */
  tile: 14,
  /** Rounded buttons (56 or 52 tall). */
  button: 16,
  /** Small buttons inside bars ("Confirm and pay"). */
  buttonSm: 14,
  /** Pills. */
  pill: 20,
  /** Banners (status, coupon applied), sticky action bar. */
  banner: 20,
  /** White and dark cards. */
  card: 22,
  /** Large cards (empty state, payment card visual). */
  cardLg: 24,
  /** Bottom sheets. */
  sheet: 28,
  /** Country code chip inside the phone field ("PK +92"). */
  chip: 10,
  /** Text fields and OTP cells. */
  field: 16,
  /** Option rows in sheets (radio rows, stepper rows) and filter chips. */
  row: 18,
  /** Photo cards (Home Group Trips, group hero). */
  photo: 24,
  /** Toggle track and nav active pill. */
  toggle: 16,
  navPill: 16,
  /** Grab handle. */
  handle: 3,
  /** Continuous progress bar (8 tall) and stepped progress (6 tall). */
  progress: 4,
  progressStep: 3,
  /** Square checkboxes: small 22, default 24 and checklist 26. */
  checkboxSm: 7,
  checkbox: 8,
  /** Error banner under OTP cells. */
  errorBanner: 14,
  /** Fully round (circles, pill buttons). */
  round: 999,
} as const;

/** v2 spacing used by the shared components (Figma auto-layout values). */
export const v2Space = {
  /** Screen side margin (frames are 428 wide with 388-wide content). */
  screenX: 20,
  /** Back button top offset below the status bar (y 52 on a 44pt status bar). */
  headerTop: 8,
  /** Back button bottom to page title (y 96 → 112). */
  titleTop: 16,
  /** Page title to its subtitle. */
  titleSubtitle: 4,
  /** Page title (or subtitle) to the first content. */
  titleBottom: 20,
  /** Gap between stacked cards. */
  stack: 12,
  /** Card padding. */
  card: 16,
  /** Banners and single-row cards (status, "Need help?"): 16 / 14. */
  bannerX: 16,
  bannerY: 14,
  /** Gap inside a card. */
  cardGap: 10,
  /** List row padding (inside a list card with 8 / 6 padding). */
  rowX: 8,
  rowY: 10,
  rowGap: 12,
  listCardX: 8,
  listCardY: 6,
  /** Two-line text blocks. */
  lineGap: 2,
  /** Empty state card. */
  emptyX: 20,
  emptyY: 28,
  emptyGap: 14,
  /** Pills. */
  pillX: 10,
  pillY: 5,
  /** Pill buttons ("Next" on onboarding). */
  buttonPillX: 40,
  buttonX: 16,
  buttonSmX: 20,
  buttonSmY: 12,
  /** Field label to field. */
  fieldLabel: 8,
  fieldX: 16,
  fieldIconGap: 10,
  /** Field to helper / error text, strength meter. */
  fieldMessage: 8,
  strengthGap: 6,
  otpGap: 10,
  /** OTP cells to the error banner. */
  otpBanner: 20,
  errorBannerX: 14,
  errorBannerY: 12,
  /** Toggle knob inset; toggle rows have 8pt vertical padding (2015:2876). */
  toggleInset: 3,
  toggleRowY: 8,
  /** Option rows (radio, stepper, language). */
  optionX: 14,
  optionY: 12,
  checkGap: 10,
  /** Segmented control padding and gap. */
  segment: 4,
  progressStepGap: 6,
  progressCaption: 8,
  /** Bottom sheet. */
  sheetTop: 12,
  sheetX: 20,
  sheetBottom: 34,
  sheetGap: 16,
  /** Sticky action bar. */
  barX: 18,
  barY: 12,
  stepperGap: 14,
  /** Photo card text and pill inset. */
  photoInset: 14,
  photoTextGap: 4,
  /** Pills on a photo card, and the Group Trips See all title block beside its price (1989:3940 / 3945). */
  photoPillGap: 6,
  photoBesideGap: 10,
  photoBesideLineGap: 3,
  /** Nav bars: tabs start 8 below the bar's top edge; labels sit 42 below the tab top. */
  navTop: 8,
  navPillTop: 4,
  navIconTop: 8,
  navLabelTop: 42,
  /** Tab screens: space under the last card, above the bottom bar (Home 2009:3960: 140 bottom padding minus the 100pt bar). */
  screenBottom: 40,
  /** Country code chip inside the phone field: 10 / 6. */
  chipX: 10,
  chipY: 6,
  /** Social button icon to label, and between social buttons. */
  socialIconGap: 8,
  socialGap: 10,
  avatarPlusGap: 8,
  plusX: 6,
} as const;

/** v2 fixed sizes. */
export const v2Sizes = {
  backButton: 44,
  icon: 24,
  /** Large icons (photo viewer close). */
  iconLg: 28,
  button: 56,
  /** Side-by-side buttons (Reschedule / Cancel booking). */
  buttonCompact: 52,
  rowTileWidth: 44,
  rowTileHeight: 32,
  segmented: 52,
  /** Compact segmented control (Split payment 1974:4167): 48 tall. */
  segmentedSm: 48,
  field: 56,
  fieldIcon: 20,
  strength: 4,
  otpCell: 64,
  toggleWidth: 52,
  toggleHeight: 32,
  toggleKnob: 26,
  /** Small toggle (Create group 3 1976:4452): 48 x 28, 22pt knob. */
  toggleWidthSm: 48,
  toggleHeightSm: 28,
  toggleKnobSm: 22,
  checkboxSm: 22,
  checkbox: 24,
  checkboxLg: 26,
  radioSm: 22,
  radio: 24,
  /** Selected radio dot: 10 in a 24 radio (scaled for 22). */
  radioDot: 10,
  progress: 8,
  progressStep: 6,
  handleWidth: 44,
  handleHeight: 5,
  stepperButton: 40,
  /** Height of the fade above a sticky action bar. */
  fade: 140,
  navTab: 64,
  navPillWidth: 56,
  groupNavPillWidth: 52,
  navPillHeight: 32,
  navMenuIcon: 28,
  /** Avatars: hero 28, rows 22, sheet rows 30. */
  avatar: 28,
  avatarSm: 22,
  avatarLg: 30,
  avatarBorder: 2,
  /** Discover rows 20 (overlap 6); Join from invite 44 (overlap 13). */
  avatarXs: 20,
  avatarXl: 44,
  avatarOverlapXs: 6,
  avatarOverlapXl: 13,
  /** Hairline dividers (nav bar top edge). */
  divider: 1,
  /** Field, OTP cell, checkbox and radio borders. */
  border: 1.5,
  avatarOverlapSm: 7,
  avatarOverlap: 8,
  avatarOverlapLg: 9,
  /** Bottom space a scrolling screen leaves so its last card clears a sticky action bar. */
  stickyBarSpace: 96,
  /** Orange unread dot (new chat messages): 10pt, on the Bookings tab icon, booking rows and Message. */
  unreadDot: 10,
} as const;

/** v2 shadow for floating cards (onboarding / success "floating cards": 0 12 16, 10%). */
export const v2Shadows = {
  float: { shadowColor: palette.nearBlack, shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.1, shadowRadius: 16, elevation: 6 },
  /** Login hero avatars: 0 12 32, 10% (2008:3099). */
  avatar: { shadowColor: palette.nearBlack, shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.1, shadowRadius: 32, elevation: 8 },
} as const;

/** v2 interaction opacities (shared so every component matches). */
export const v2Opacity = {
  /** Not drawn in Figma. */
  pressed: 0.85,
  /** Disabled Continue on the code screen (2008:3135). */
  disabled: 0.35,
  /** Sheet overlay: dark at 50%. */
  overlay: 0.5,
} as const;

/**
 * Onboarding and auth screens (App Design 2 "Sign in and sign up" 2008:2992).
 * White "floating cards" layout: positions are measured in the 428 x 926 frame.
 */
export const v2Auth = {
  /** Logo row: mark 24.43 x 22, "Moment" Bold 16, 6pt lime dot, 8 apart; top at y60 (16 below the status bar). */
  logoTop: 16,
  logoMarkWidth: 24.43,
  logoMarkHeight: 22,
  logoDot: 6,
  logoGap: 8,
  /** Login hero (orbits and avatars): 300 x 180, top at y110; content starts at y316. */
  heroTop: 50,
  heroWidth: 300,
  heroHeight: 180,
  heroToContent: 26,
  avatarBorder: 3,
  /** Title row: back button bottom to title (y96 -> 112), title to subtitle. */
  titleTop: 16,
  titleGap: 6,
  /** Gap between blocks in the form column; the code screen uses 20. */
  gap: 16,
  codeGap: 20,
  /** Divider ("or") row. */
  dividerGap: 12,
  /** Primary button bottom edge sits 32 above the frame bottom. */
  bottom: 32,
  /** Hero badge (Reset link sent, Face ID): 120 lime square, radius 36, 56pt icon, top at y240. */
  badge: 120,
  badgeRadius: 36,
  badgeIcon: 56,
  badgeTop: 144,
  /** Badge bottom to the hero title (Reset link sent: 360 -> 420; Face ID: 360 -> 500 with its rings). */
  badgeToTitle: 60,
  faceIdBadgeToTitle: 140,
  /** Face ID: outer ring top (y150) below the "Skip for now" line (y64, 21 tall). */
  faceIdRingTop: 65,
  /** Face ID dashed rings around the badge. */
  ringOuter: 300,
  ringInner: 220,
  /** Hero title to body. */
  heroTextGap: 12,
  /** Stacked buttons at the bottom (Face ID) and the resend row under a button (Reset link sent). */
  stackGap: 10,
  resendGap: 14,
  inlineGap: 6,
  /** Account chip on Enter password: 12 / 10 padding, radius 20, 28pt avatar. */
  chipX: 12,
  chipY: 10,
  chipRadius: 20,
  chipAvatar: 28,
  /** Permission sheets: 72 lime tile, radius 24, 34pt icon. */
  permissionTile: 72,
  permissionTileRadius: 24,
  permissionIcon: 34,
  /** Onboarding / Face ID "Skip for now" top (y64). */
  skipTop: 20,
} as const;

/**
 * Onboarding 1 to 4 (2005:3040 .. 2005:3285) and Splash (2005:3365). Positions
 * are in the 428 x 926 frame; the illustration is drawn on a 428 x 400 canvas
 * (frame y140 to 540) and scaled to the screen.
 */
export const v2Onboarding = {
  canvasWidth: 428,
  canvasHeight: 400,
  /** Canvas top (y140) and title top (y596), measured below the 44pt status bar. */
  canvasTop: 96,
  textTop: 552,
  /** Frame height between the status bar and the home indicator (926 - 44 - 34). */
  frameHeight: 848,
  titleWidth: 360,
  bodyWidth: 320,
  textGap: 12,
  /** Next / Get started: 56 pill, bottom edge 36 above the home indicator. */
  ctaBottom: 36,
  /** Page dots: 8 tall, active 24 wide, 6 apart, 32 above the button. */
  dot: 8,
  dotActive: 24,
  dotGap: 6,
  dotsToCta: 32,
  /** Floating cards. */
  cardRadius: 18,
  chipRadius: 14,
  confirmedRadius: 16,
  cardPadding: 8,
  rowPadding: 6,
  rowPhoto: 36,
  rowPhotoRadius: 10,
  photoRadius: 12,
  tileRadius: 20,
  centerTileRadius: 24,
  centerTileBorder: 4,
  tickCircle: 24,
  checkBox: 18,
  checkBoxRadius: 6,
  bar: 6,
  stackAvatar: 24,
  stackOverlap: 8,
  tripPhoto: 64,
  tripPhotoRadius: 14,
  heart: 32,
  heartIcon: 16,
  star: 11,
  starLg: 14,
  tilt: 8,
  /** Splash: 104 lime badge (radius 32) with a 62 x 56 mark, orbits 360 / 240; text 77 and 121 below the centre. */
  splashBadge: 104,
  splashBadgeRadius: 32,
  splashMarkWidth: 62.18,
  splashMarkHeight: 56,
  splashOrbitOuter: 360,
  splashOrbitInner: 240,
  splashTitleOffset: 77,
  splashTaglineOffset: 121,
} as const;

/** Photo card scrim: dark from 0% to 10% (at 35% height) to 92% at the bottom (Home Group Trips 1988:3775). */
/** v2 Home and its See all screens (Home 1988:3862, See all 1989:3576 / 3724 / 3862 / 3974). */
export const v2Home = {
  /** Space between Home blocks (top, categories, sections). */
  sectionGap: 24,
  /** Header + search block gap; section title to its content. */
  topGap: 16,
  headerToContent: 12,
  /** Header: city row (pin 18, gap 4), 44pt round buttons 8 apart, 22pt icons. */
  pin: 18,
  cityGap: 4,
  headerButton: 44,
  headerButtonGap: 8,
  headerIcon: 22,
  /** Unread dot on the chat button: 10pt orange at (34, 12) of the 44pt button. */
  unreadDot: 10,
  unreadDotInset: 7,
  /** Search bar: 56 tall, radius 18, 16 / 6 padding, 20pt icon, 44pt dark filter key (radius 14, 18pt icon). */
  searchHeight: 56,
  searchLeft: 16,
  searchRight: 6,
  searchIcon: 20,
  filterKey: 44,
  filterIcon: 18,
  /** Category row: 58pt tiles, radius 20, 26pt icons, label 8 below, 8 apart. */
  categoryTile: 58,
  categoryRadius: 20,
  categoryIcon: 26,
  categoryGap: 8,
  /** Coming up: dark card, radius 22, 12 padding, 64pt photo (radius 16), 44pt chevron key. */
  comingPadding: 12,
  comingPhoto: 64,
  comingPhotoRadius: 16,
  comingKey: 44,
  textGap: 4,
  /** Quiz banner: 180 tall, radius 24, 16 inset; Start key 16 / 10 padding, radius 14. */
  quizHeight: 180,
  quizInset: 16,
  keyX: 16,
  keyY: 10,
  /** Popular near you card: 248 wide, 150pt photo, radius 22, pill inset 12, 14 padding, 3pt text gap. */
  popularWidth: 248,
  popularPhoto: 150,
  popularInset: 12,
  popularPadding: 14,
  cardTextGap: 3,
  /** Rating chip on photos: white, radius 14, 8 / 5 padding, 4pt gap, 14pt star. */
  ratingX: 8,
  ratingY: 5,
  ratingRadius: 14,
  star: 14,
  /** Top pros tile: 112 wide, radius 20, 10 / 14 padding, 6pt gap, 64pt avatar; rating chip radius 10, 8 / 3, 12pt star. */
  proWidth: 112,
  proX: 10,
  proY: 14,
  proGap: 6,
  avatar: 64,
  proRatingX: 8,
  proRatingY: 3,
  proRatingGap: 3,
  starSm: 12,
  /** Rails: 12 between cards (Top pros 10). */
  railGap: 12,
  proRailGap: 10,
  /** Group Trips: Home card 300 x 210; See all card full width x 190, two pills 6 apart, price beside the title. */
  tripWidth: 300,
  tripHeight: 210,
  tripListHeight: 190,
  tripPillGap: 6,
  tripTextGap: 10,
  /** List rows (Just for you, See all): radius 20, 10 padding, 12 gap, 72pt photo (radius 16). */
  rowPadding: 10,
  rowRadius: 20,
  rowPhoto: 72,
  rowPhotoRadius: 16,
  listGap: 10,
  /** Invite banner: dark, radius 24, 20 padding. */
  invitePadding: 20,
  /** See all filter chips: 16 / 9 padding, radius 18, 8 apart; chips to list 16. */
  chipX: 16,
  chipY: 9,
  chipRadius: 18,
  chipGap: 8,
  chipsToList: 16,
  /** Space under the last block, above the bottom bar (140 bottom padding minus the 100pt bar). */
  bottom: 40,
} as const;

export const v2Scrim = {
  colors: [0, 0.1, 0.92] as const,
  locations: [0, 0.35, 1] as const,
} as const;

/**
 * v2 Search and filters (Search 2003:2919, Results 2003:3005, No results
 * 2003:3123, Filters 2003:3176 / 3298, sheets Where 2003:3432, When 2003:3587,
 * Language 2003:3952). Positions are measured in the 428 x 926 frame.
 */
export const v2Search = {
  /** Search field beside the back button: 48 tall, radius 24, 16 padding, 10 gap; 1.5 dark border while typing. */
  fieldHeight: 48,
  fieldRadius: 24,
  /** Back button to field (20 + 44 + 12 = 76). */
  fieldGap: 12,
  /** Clear key: 24 grey circle (radius 12) with the 14pt plus turned 45 degrees. */
  clearKey: 24,
  clearIcon: 14,
  /** Field in the Where sheet: 52 tall, radius 26. */
  sheetFieldHeight: 52,
  sheetFieldRadius: 26,
  /** Field bottom (y98) to the content (y122) on Search and No results; to the chips (y114) on Results. */
  headerToContent: 24,
  headerToChips: 16,
  /** Chips row (46 tall at y114) to the result count (y170), count to the first card (y200). */
  chipsToCount: 10,
  countToList: 9,
  /** Pills you tap (Recent, quick filters, categories, ratings): Bold 14, 14 / 10 padding, radius 20, 8 apart; 16pt filter icon, 6 gap. */
  chipX: 14,
  chipY: 10,
  chipRadius: 20,
  chipGap: 8,
  chipIcon: 16,
  chipIconGap: 6,
  /** Small pills (Shop, Solo pro, distance, "Within 5 km"): Bold 12, 12 / 7 padding, radius 20. */
  pillX: 12,
  pillY: 7,
  /** Recent row title to its pills; between blocks. */
  sectionGap: 10,
  blockGap: 20,
  /** Suggestions card: 8 padding and gap, rows 8 padding, 12 gap, 44pt photo (radius 12; solo pros round). */
  suggestPadding: 8,
  suggestPhoto: 44,
  suggestPhotoRadius: 12,
  /** Result cards: 150pt photo, 12 inset for its chips; 16 / 14 body, 14 between cards. */
  resultPhoto: 150,
  resultInset: 12,
  resultX: 16,
  resultY: 14,
  resultGap: 14,
  /** Rating chip on photos: white, 10 / 6 padding, radius 16, 12pt star, 4 gap. */
  ratingX: 10,
  ratingY: 6,
  ratingRadius: 16,
  ratingStar: 12,
  /** Heart on photos: 36 white circle, 18pt icon. */
  heart: 36,
  heartIcon: 18,
  /** No results card: 24 / 32 padding, 14 gap, 64 soft lime circle with a 28pt icon. */
  emptyX: 24,
  emptyY: 32,
  emptyIconCircle: 64,
  emptyIcon: 28,
  /** Filters: close key icon 22; "Filters" title top (y112) and groups top (y164). */
  closeIcon: 22,
  titleTop: 16,
  titleToGroups: 18,
  /** Where / When / Language card: 16 / 6 padding, rows 12 tall padding, 40pt icon circle, 20pt icon. */
  rowsY: 6,
  rowY: 12,
  rowIconCircle: 40,
  rowIcon: 20,
  /** Slider: 24 tall, 6pt track (radius 3), 24pt lime knob with a 3pt dark ring. */
  sliderHeight: 24,
  sliderTrack: 6,
  sliderKnob: 24,
  sliderKnobBorder: 3,
  /** Fade above the "Show N results" button (150 tall, solid from 40%). */
  fade: 150,
  /** Sheets: option rows 16 / 14, radius 16; Where radio 22 with a 10pt lime dot. */
  optionRadius: 16,
  radio: 22,
  radioDot: 10,
  /** When sheet: 44pt day circles; legend dots 10, 6 to their label, 14 between items. */
  day: 44,
  legendDot: 10,
  legendGap: 6,
  legendItemGap: 14,
} as const;

/**
 * Listing pages (App Design 2): Business details 1990:3572 (tabs 1990:3573 /
 * 3680 / 3793 / 3884, About 1991:3602), Membership details 1991:3758, Write a
 * review 1991:3827 and Solo pro profile 1991:3898. Frames are 428 x 926 with
 * a 44pt status bar; values below are measured from below it.
 */
export const v2Listing = {
  /** Hero photo under the status bar (300 - 44) and how far the sheet overlaps it. */
  heroHeight: 256,
  /** Hero scrim: dark at 45% on top, clear at 30%, 25% at the bottom (1990:3575). */
  heroScrim: { alphas: [0.45, 0, 0.25] as const, locations: [0, 0.3, 1] as const },
  sheetOverlap: 32,
  sheetPadding: 20,
  sheetGap: 16,
  /** Back, heart and share: 44pt white circles 8pt below the status bar, 8pt apart. */
  topButtonTop: 8,
  topButtonGap: 8,
  topIcon: 22,
  /** Pinned tabs (not in Figma): 8pt under the top buttons, 12pt above the content, on the page grey. */
  pinnedTabsGap: 8,
  pinnedTabsBottom: 12,
  /** Page dots: 50pt above the hero's bottom edge, active 18 x 6, others 6, 6 apart. */
  dotsBottom: 50,
  dotActive: 18,
  dot: 6,
  dotGap: 6,
  dotIdleAlpha: 0.6,
  /** Identity card. */
  identityPadding: 16,
  identityGap: 10,
  logo: 56,
  logoRadius: 16,
  logoGap: 12,
  nameGap: 6,
  tick: 18,
  ratingX: 10,
  ratingY: 6,
  ratingRadius: 14,
  ratingGap: 4,
  ratingStar: 14,
  pillsGap: 8,
  /** Service rows (1990:3649). */
  rowPadding: 10,
  rowRadius: 20,
  rowGap: 12,
  rowPhoto: 68,
  rowPhotoRadius: 16,
  rowLineGap: 3,
  addButton: 40,
  /** Small chips: Services categories (1990:3754) and review tags (1991:3877). */
  chipX: 14,
  chipY: 8,
  chipRadius: 16,
  chipGap: 8,
  /** Membership tab: featured plan (dark) and plan rows. */
  planPadding: 18,
  planGap: 12,
  planPriceGap: 6,
  planButton: 48,
  planButtonRadius: 14,
  planRowViewX: 14,
  planRowViewY: 9,
  /** Reviews tab. */
  summaryGap: 18,
  barsGap: 6,
  barLabelGap: 8,
  bar: 6,
  barRadius: 3,
  reviewAvatar: 36,
  reviewHeadGap: 10,
  reviewGap: 8,
  reviewStar: 14,
  reviewStarGap: 2,
  reviewPhoto: 56,
  /** About tab. */
  infoGap: 8,
  hoursY: 6,
  hoursRowY: 10,
  teamGap: 14,
  teamAvatar: 52,
  teamNameGap: 4,
  directionsX: 12,
  directionsY: 8,
  /** Solo pro "Recent work": four square tiles a row. */
  portfolioColumns: 4,
  portfolioGap: 8,
  portfolioRadius: 16,
  /** Membership details and Write a review: content below the back button. */
  pageTop: 16,
  detailsPlanY: 20,
  detailsLogo: 36,
  detailsLogoRadius: 10,
  detailsLogoGap: 10,
  includedPhoto: 44,
  includedPhotoRadius: 12,
  radio: 22,
  radioDot: 10,
  /** Write a review. */
  reviewBizPadding: 12,
  reviewBizLogo: 48,
  reviewBizLogoRadius: 14,
  ratingCardY: 18,
  rateStar: 36,
  rateStarGap: 10,
  reviewField: 96,
  photoTile: 72,
  photoTileRadius: 16,
  photoTileGap: 10,
  photoRemove: 22,
} as const;

/**
 * Booking flow (App Design 2 "Booking flow" 1993:3433): Confirm booking
 * 1993:3570, its sheets (1994:3437 to 1994:4358) and Booking confirmed 1994:4521.
 */
export const v2Booking = {
  /** Dark business card: 12 padding, 56pt logo (radius 16). */
  bizPadding: 12,
  bizLogo: 56,
  bizLogoRadius: 16,
  /** "Edit" / "Change" / "Add" chip in a card header: grey, Bold 12, 12 / 6, radius 12. */
  editX: 12,
  editY: 6,
  editRadius: 12,
  /** Date / Start / Ends boxes: grey, 12 / 10, radius 14, 10 apart. */
  boxX: 12,
  boxY: 10,
  boxGap: 10,
  /** Coupon applied banner: limeSoft, 16 / 14, radius 20. */
  couponX: 16,
  couponY: 14,
  /** Pick a time: rows of four 48pt times (radius 14), 8 apart. */
  timesPerRow: 4,
  time: 48,
  timeGap: 8,
  /** Taken times: white with a 1pt dashed border (1994:3820). */
  takenBorder: 1,
  /** Pick a day legend: 10pt dots, 6 to the label, 14 between items. */
  legendDot: 10,
  legendDotGap: 6,
  legendGap: 14,
  /** Notes: 140 tall grey box, radius 18, 16 padding, 1.5 dark border; 300 characters (Figma "52 / 300"). */
  notesHeight: 140,
  notesMax: 300,
  /** Coupon field: 56 tall, radius 16, 16 left and 6 right padding; Apply 16 / 12, radius 12. */
  couponFieldLeft: 16,
  couponFieldRight: 6,
  applyX: 16,
  applyY: 12,
  applyRadius: 12,
  /** "Available for you" coupons: dashed lime border, radius 18, 14 / 12; "Use" 12 / 8, radius 12. */
  useX: 12,
  useY: 8,
  /** "+ Add a card": dashed grey border, 14 padding. */
  addCardPadding: 14,
  /** Booking confirmed: content 110 from the top (66 below a 44pt status bar), 96pt lime check, ticket 18 padding with a 48pt logo (radius 14). */
  doneTop: 66,
  doneCheck: 96,
  ticketPadding: 18,
  ticketLogo: 48,
  ticketLogoRadius: 14,
  /** Buttons at the bottom: 10 apart. */
  doneButtonGap: 10,
} as const;

/**
 * Bookings (App Design 2 "Bookings" 1995:3181): Bookings 1995:3182, Empty
 * 1995:3300, Filter sheet 1995:3393, Cart 1995:3492 / 3591, Booking details
 * 1996:3527 (full scroll 1996:3401) and Chat with provider 1996:3638.
 * Booking rows use the v2Home list row (radius 20, 10 padding, 72pt photo).
 */
export const v2Bookings = {
  /** Header 12pt below the status bar; 48pt white cart button with a 22pt icon. */
  headerTop: 12,
  cartButton: 48,
  cartIcon: 22,
  /** Orange count on the cart: 20pt circle at (30, -2) of the button. */
  cartBadge: 20,
  cartBadgeLeft: 30,
  cartBadgeTop: -2,
  /** Header (y56, 57 tall) to the segmented control (y136); control to the content (y208); 12 between blocks. */
  headerToTabs: 23,
  tabsToContent: 20,
  gap: 12,
  /** Next booking photo card: 190 tall; lime "Details" key 14 / 9, radius 14. */
  heroHeight: 190,
  detailsX: 14,
  detailsY: 9,
  /** "Filter" chip beside Later: white, 12 / 7, radius 14. */
  chipX: 12,
  chipY: 7,
  chipRadius: 14,
  /** Empty art (1995:3348): 230 x 124, a 104pt photo between two 96pt ones turned 6 degrees, 4pt white borders. */
  artWidth: 230,
  artHeight: 124,
  artPhoto: 96,
  artCenter: 104,
  artCenterLeft: 63,
  artLeftLeft: 4.75,
  artLeftTop: 16.7,
  artRightLeft: 128.7,
  artRightTop: 26.7,
  artBorder: 4,
  artTilt: 6,
  /** Filter sheet: options 10 apart, 14 padding, radius 16. */
  optionGap: 10,
  optionPadding: 14,
  optionRadius: 16,
  /** Cart card: 16 padding, 10 gap; 44pt logo (radius 14), 12 beside it; Checkout 16 / 10, radius 14. */
  logo: 44,
  logoRadius: 14,
  logoGap: 12,
  checkoutX: 16,
  checkoutY: 10,
  /** Placeholder while a cart card loads (a card with two services). */
  cartSkeleton: 189,
  /** Cart empty (1995:3621): 80pt soft lime circle with a ✓. */
  emptyTick: 80,
  /** Booking details: status banner 10pt dot, 12 gap; ticket 52pt logo (radius 14), boxes 8 apart. */
  statusDot: 10,
  ticketLogo: 52,
  ticketLogoRadius: 14,
  boxGap: 8,
  /** Address card icon; quick action tiles 8 / 14, radius 18, 6 gap, 40pt grey circle with a 20pt icon, 10 apart. */
  addressIcon: 22,
  actionX: 8,
  actionY: 14,
  actionGap: 6,
  actionCircle: 40,
  actionIcon: 20,
  actionsGap: 10,
  /** Chat header: 44pt round logo 12 after the back button, 10 to the name; 8pt status dot, 6 to its label; 20 to the messages. */
  chatHeaderGap: 12,
  chatAvatar: 44,
  chatNameGap: 10,
  chatDot: 8,
  chatDotGap: 6,
  chatTop: 20,
  /** Booking card on top of the chat: 12 padding, 48pt photo (radius 12), radius 18. */
  chatCardPadding: 12,
  chatCardPhoto: 48,
  chatCardPhotoRadius: 12,
  /** Bubbles: 14 / 10, radius 18 with a 6pt corner on the sender side, 4 between text and time, 260pt text; 12 apart. */
  bubbleX: 14,
  bubbleY: 10,
  bubbleRadius: 18,
  bubbleTail: 6,
  bubbleGap: 4,
  bubbleText: 260,
  messageGap: 12,
  chatPhoto: 200,
  /** Composer: 48pt round "+", field and lime send key, 10 apart; field 16 side padding. */
  composer: 48,
  composerGap: 10,
  composerMaxHeight: 120,
} as const;

/**
 * v2 Bucket List (Lists 1999:3162, Empty 1999:3240, List detail 1999:3281 and
 * the save, options, rename and delete sheets 2000:3180 ... 2000:4438).
 * Positions are measured in the 428 x 926 frame (44pt status bar).
 */
export const v2BucketList = {
  /** Lists: subtitle (y150) to the grid (y196); title to the empty card (y176). */
  titleToGrid: 25,
  titleToEmpty: 30,
  /** Empty card: 24 / 32 padding. */
  emptyX: 24,
  emptyY: 32,
  /** Grid: two cards 12 apart, rows 16 apart; photos 8 above the name. */
  colGap: 12,
  rowGap: 16,
  cardGap: 8,
  /** Collage: 188 tall, 4 between photos; the side column is 64 wide (two 92pt photos). */
  collageHeight: 188,
  collageGap: 4,
  collageSide: 64,
  /** New list tile: 44pt lime circle with a 22pt plus, 10 above the label. */
  newTileGap: 10,
  newCircle: 44,
  plusIcon: 22,
  /** "Plan it with your crew" dark card: 18 padding, 12 gap; lime Share key 14 / 10, radius 14. */
  planPadding: 18,
  planGap: 12,
  keyX: 14,
  keyY: 10,
  /** Empty art: three 84 x 104 photos, 3pt white border, radius 18, overlapping 18, outer ones turned 8 degrees. */
  artWidth: 84,
  artHeight: 104,
  artBorder: 3,
  artRadius: 18,
  artOverlap: 18,
  artTilt: 8,
  /** Lime heart circles: empty 48 (24 icon), Saved sheet 64 (30 icon). */
  emptyHeart: 48,
  emptyHeartIcon: 24,
  savedHeart: 64,
  savedHeartIcon: 30,
  /** List detail cover: 320 tall in the frame (276 below the status bar); scrim clear at 30% to dark 85%. */
  coverHeight: 276,
  coverScrim: { alphas: [0, 0, 0.85] as const, locations: [0, 0.3, 1] as const },
  coverPadding: 32,
  /** Title to the shared-with row; 26pt faces with a 2pt white border, 8 to the caption. */
  coverTitleGap: 8,
  face: 26,
  faceGap: 8,
  /** Top buttons: 44pt white circles with 22pt icons, 12 apart. */
  topIcon: 22,
  topGap: 12,
  /** Cover to the type pills; pills 12 / 7, radius 20, 8 apart; 12 to the first item. */
  coverToPills: 20,
  pillX: 12,
  pillY: 7,
  pillGap: 8,
  /** Item rows: white, radius 20, 10 padding, 12 gap; 84pt photo (radius 14); 12 apart. */
  itemRadius: 20,
  itemPadding: 10,
  itemGap: 12,
  itemPhoto: 84,
  itemPhotoRadius: 14,
  itemTextGap: 4,
  /** Price then star and rating: star 12, 3 to the rating, 8 after the price. */
  star: 12,
  starGap: 3,
  priceGap: 8,
  /** Sticky "Start a plan" bar: radius 22, 16 / 12; lime key 16 / 12, radius 14. */
  barRadius: 22,
  barX: 16,
  barY: 12,
  barKeyX: 16,
  barKeyY: 12,
  /** Sheets: header photo 56 (radius 14); option rows grey, radius 18, 14 padding, 12 gap, 40pt white circle, 20pt icon. */
  headerPhoto: 56,
  headerPhotoRadius: 14,
  optionPadding: 14,
  optionGap: 12,
  optionCircle: 40,
  optionIcon: 20,
  optionTextGap: 2,
  /** Pick a list rows: 10 padding, 48pt photo (radius 12). */
  pickPadding: 10,
  pickPhoto: 48,
  pickPhotoRadius: 12,
  /** Saved and Delete sheets: 12 between the centred lines; 10 between side-by-side buttons. */
  centerGap: 12,
  buttonGap: 10,
  deleteCircle: 64,
  deleteIcon: 28,
} as const;

/**
 * v2 Groups, part a (Groups home 1969:3843, New user 1979:4316, Discover
 * 1977:4443, Create group 1976:4226 / 4321 / 4400, Join from invite 1979:4248,
 * Join requests 1979:4407). Measured in the 428 x 926 frame (44pt status bar).
 */
export const v2Groups = {
  /** Header 12 below the status bar; title to subtitle 2; 48pt dark "+" (lime, Bold 24). */
  headerTop: 12,
  titleGap: 2,
  newButton: 48,
  /** Header (y56) to the segmented control (y136); control to "Coming up" (y212). */
  headerToTabs: 23,
  tabsToContent: 24,
  /** Section titles to their content; sections 20 apart; rows 10 apart. */
  sectionGap: 14,
  sectionsGap: 20,
  rowsGap: 10,
  /** Coming up hero: 196 tall, radius 24, 16 inset; scrim clear to 15% at 35% to dark 92%. */
  heroHeight: 196,
  heroInset: 16,
  heroScrim: { alphas: [0, 0.15, 0.92] as const, locations: [0, 0.35, 1] as const },
  heroTextGap: 10,
  heroPillGap: 8,
  /** "3 of 4 paid" chip on the hero: white 16%, 10 / 6, radius 14. */
  heroChipAlpha: 0.16,
  heroChipX: 10,
  heroChipY: 6,
  heroChipRadius: 14,
  /** Group rows: white, radius 20, 12 padding, 14 gap; 64pt photo (radius 16); lines 4 apart; faces 8 to the caption. */
  rowRadius: 20,
  rowPadding: 12,
  rowGap: 14,
  rowPhoto: 64,
  rowPhotoRadius: 16,
  rowLineGap: 4,
  rowNameGap: 8,
  /** New user card: white, radius 20, 16 / 24, 14 gap; buttons 10 apart, outlined key 48 tall with a 1pt ring. */
  emptyRadius: 20,
  emptyX: 16,
  emptyY: 24,
  emptyGap: 14,
  emptyButtonsGap: 10,
  outlineButton: 48,
  outlineBorder: 1,
  /** Popular public groups tiles: 188 wide, radius 18; 80pt photo; 12 / 10 text padding, 2 gap; 12 apart. */
  tileWidth: 188,
  tileRadius: 18,
  tilePhoto: 80,
  tileX: 12,
  tileY: 10,
  tileGap: 12,
  /** Placeholder while a tile loads (80 photo + 10 / 10 padding + two lines). */
  tileSkeleton: 138,
  /** Discover: search box white 52, radius 16, 16 side padding, 20pt icon 10 to the text; content blocks 12 apart. */
  searchHeight: 52,
  searchRadius: 16,
  searchX: 16,
  searchIcon: 20,
  searchGap: 10,
  blockGap: 12,
  chipGap: 8,
  /** Discover chips: 14 / 9, radius 18. */
  chipX: 14,
  chipY: 9,
  chipRadius: 18,
  /** Discover rows: radius 20, 12 padding, 12 gap; 72pt photo (radius 16); faces 6 to the pill. */
  discoverPhoto: 72,
  discoverGap: 12,
  discoverMetaGap: 6,
  /** Join key on a Discover row: 12 / 9, radius 14. */
  joinX: 12,
  joinY: 9,
  joinRadius: 14,
  /** Create group: steps bar 300 wide from x80 (centred between the close key and the edge), title block 20 below. */
  stepsWidth: 300,
  stepsTop: 18,
  stepsToTitle: 24,
  /** Cover picker: radius 20, 16 / 12, 14 gap; 52pt soft lime tile, radius 18. */
  coverRadius: 20,
  coverX: 16,
  coverY: 12,
  coverTile: 52,
  coverTileRadius: 18,
  coverPreview: 140,
  /** Name field: 1.5pt dark ring when filled. Content blocks 12 apart. */
  formGap: 12,
  /** Type tiles: 2 columns 10 apart; 14 / 12, radius 18, 6 gap; 36pt icon tile (radius 12) with a 22pt icon. */
  typeGap: 10,
  typeX: 14,
  typeY: 12,
  typeRadius: 18,
  typeInnerGap: 6,
  typeIconTile: 36,
  typeIconRadius: 12,
  typeIcon: 22,
  /** Interests: sections 18 apart, label 10 to chips; chips 16 / 10, radius 20, 8 apart. */
  interestSectionGap: 18,
  interestLabelGap: 10,
  interestX: 16,
  interestY: 10,
  interestRadius: 20,
  interestGap: 8,
  noteRadius: 20,
  notePadding: 16,
  /** Privacy option cards: 16 padding, radius 20, 14 gap. Safety card radius 20, 4 vertical; rows 16 / 12, 12 gap. */
  optionPadding: 16,
  optionRadius: 20,
  optionGap: 14,
  safetyY: 4,
  safetyRowX: 16,
  safetyRowY: 12,
  safetyRowGap: 12,
  /** Join from invite: 420pt cover (scrim 40% to 10% at 45% to dark 95%); centred block at y239, 10 gap; sheet from y396, radius 28, 20 / 24, 12 gap. */
  inviteCover: 420,
  inviteScrim: { alphas: [0.4, 0.1, 0.95] as const, locations: [0, 0.45, 1] as const },
  inviteBlockTop: 195,
  inviteGap: 10,
  inviteSheetTop: 352,
  inviteSheetRadius: 28,
  inviteSheetX: 20,
  inviteSheetY: 24,
  inviteSheetGap: 12,
  inviteActionsGap: 8,
  /** Join requests: cards 16 padding, radius 20, 12 gap; 48pt avatar; buttons 44 tall, radius 16, 10 apart. */
  requestPadding: 16,
  requestRadius: 20,
  requestGap: 12,
  requestAvatar: 48,
  requestPillGap: 6,
  requestButton: 44,
  requestButtonRadius: 16,
  requestButtonsGap: 10,
  /** Group placeholder (until 8b): 260pt cover. */
  placeholderCover: 260,
} as const;

/** Inside a group (Phase 8b): For you 1972:3873, Suggestions 1973:3910, Chat 1974:4248, Members 1976:4114, Suggest to a group 1977:4265. */
export const v2GroupInside = {
  /** For you cover: 300 tall (from the top of the screen); scrim 55% to 10% at 40% to 90%. */
  cover: 300,
  coverScrim: { alphas: [0.55, 0.1, 0.9] as const, locations: [0, 0.4, 1] as const },
  /** Cover text block: 8 gap, pills 6 apart; 24 above the sheet. */
  coverGap: 8,
  coverPillGap: 6,
  coverToSheet: 24,
  /** Faces to "4 members": 8. */
  coverFacesGap: 8,
  /** "+ Invite" and "Vote" keys: 14 / 8, radius 18 (16 for Vote). */
  keyX: 14,
  keyY: 8,
  inviteRadius: 18,
  voteRadius: 16,
  /** Grey sheet over the cover: radius 28, 20 / 24, 20 between blocks. */
  sheetOverlap: 24,
  sheetRadius: 28,
  sheetX: 20,
  sheetY: 24,
  sheetGap: 20,
  /** Active vote card: dark, radius 20, 16 / 14, 12 gap; 10pt orange dot. */
  voteCardRadius: 20,
  voteCardX: 16,
  voteCardY: 14,
  voteCardGap: 12,
  voteDot: 10,
  /** Section title to content 10 (vibe) or 12 (picks). */
  vibeGap: 10,
  sectionGap: 12,
  /** Vibe chips: white, 14 / 8, radius 18, 8 apart. */
  chipX: 14,
  chipY: 8,
  chipRadius: 18,
  chipGap: 8,
  /** Pick cards: 260 wide, radius 20, 12 apart; 150pt photo; "Fits" pill 12 in; body 14 padding, 4 gap, price row 6 above. */
  pickWidth: 260,
  pickRadius: 20,
  pickGap: 12,
  pickPhoto: 150,
  pickPillInset: 12,
  pickPadding: 14,
  pickLineGap: 4,
  pickPriceTop: 6,
  /** "Suggest" key on a pick: 12 / 8, radius 14. */
  suggestX: 12,
  suggestY: 8,
  suggestRadius: 14,
  /** Shared lists rows: 48pt photo, radius 12. */
  listPhoto: 48,
  listPhotoRadius: 12,
  /** Suggestions page: content 14 apart; filter chips 16 / 9, radius 18. */
  pageGap: 14,
  filterX: 16,
  filterY: 9,
  filterRadius: 18,
  /** Leading card: radius 20, photo 140, body 16 padding and 10 gap; note avatar 28; progress 8; buttons 48 tall, radius 16, 10 apart. */
  leadRadius: 20,
  leadPhoto: 140,
  leadPadding: 16,
  leadGap: 10,
  noteAvatar: 28,
  progress: 8,
  voteButton: 48,
  voteButtonRadius: 16,
  /** Compact suggestion rows: 12 padding, radius 20, 12 gap; 72pt photo radius 14; lines 3 apart. */
  rowPadding: 12,
  rowRadius: 20,
  rowGap: 12,
  rowPhoto: 72,
  rowPhotoRadius: 14,
  rowLineGap: 3,
  /** Chat: day chip 12 / 6, radius 12; sender avatar 30; cards radius 18, 14 padding, 8 gap; option keys 14 / 8, radius 14. */
  dayX: 12,
  dayY: 6,
  dayRadius: 12,
  senderAvatar: 30,
  senderGap: 8,
  chatCardRadius: 18,
  chatCardPadding: 14,
  chatCardGap: 8,
  chatCardPhoto: 56,
  chatCardPhotoRadius: 12,
  optionX: 14,
  optionY: 8,
  optionRadius: 14,
  /** Members: invite card lime radius 20, 16 padding, 12 gap; Share key 14 / 10, radius 14. */
  inviteCardRadius: 20,
  inviteCardPadding: 16,
  inviteCardGap: 12,
  shareX: 14,
  shareY: 10,
  shareRadius: 14,
  /** Member list: white radius 20, 4 vertical; rows 16 / 9, 12 gap, 1pt divider; 40pt avatar; name to badge 2. */
  listRadius: 20,
  listY: 4,
  memberX: 16,
  memberY: 9,
  memberGap: 12,
  memberAvatar: 40,
  memberLineGap: 2,
  divider: 1,
  /** Settings rows: 16 / 12. Members page blocks 10 apart. */
  settingY: 12,
  membersGap: 10,
  /** Suggest to a group sheet: 56pt photo radius 14; group rows 14 / 12, radius 18, 12 gap; note field 16 padding, radius 14, 88 tall. */
  sheetPhoto: 56,
  sheetPhotoRadius: 14,
  groupRowX: 14,
  groupRowY: 12,
  groupRowRadius: 18,
  groupRowGap: 12,
  noteField: 88,
  notePadding: 16,
  noteRadius: 14,
  /** Start a vote sheet: up to 4 options. */
  pollMaxOptions: 4,
  /** Invite / Remove key on Invite to edit rows keeps one width while it switches. */
  inviteKeyMin: 72,
} as const;

/**
 * Group plans (Plans 1973:4017, Plan detail 1973:4131, Create plan 1977:4167,
 * Checklist 1974:4044, Split payment 1974:4167).
 */
export const v2GroupPlans = {
  /** Plain pages: header (y56) to the title (y112), title block to content (y189); blocks 14 apart (12 on Checklist, Create plan, Split payment). */
  pageGap: 14,
  formGap: 12,
  /** Dark 44pt "+" (New plan) in the Plans header. */
  addButton: 44,
  /** Plan card: radius 20; 96pt photo, kind pill 12 in; body 16 padding, 10 gap; pills 6 apart. */
  cardRadius: 20,
  cardPhoto: 96,
  cardPillInset: 12,
  cardPadding: 16,
  cardGap: 10,
  pillGap: 6,
  /** Past plan row: 12 padding, radius 20, 12 gap; 48pt photo radius 12; lines 2 apart. */
  pastPadding: 12,
  pastRadius: 20,
  pastGap: 12,
  pastPhoto: 48,
  pastPhotoRadius: 12,
  lineGap: 2,
  /** Plan detail cover: 300 tall; scrim 50% to 5% at 40% to 90%; sheet overlaps 24. */
  cover: 300,
  coverScrim: { alphas: [0.5, 0.05, 0.9] as const, locations: [0, 0.4, 1] as const },
  coverGap: 8,
  coverPillGap: 6,
  coverFacesGap: 8,
  sheetOverlap: 24,
  sheetRadius: 28,
  sheetX: 20,
  sheetY: 24,
  sheetGap: 14,
  /** Dark summary cards (readiness, "5 of 9 packed"): radius 20, 16 padding, 10 gap. */
  darkRadius: 20,
  darkPadding: 16,
  darkGap: 10,
  /** Step cards: radius 20, 14 padding, 12 gap; 36pt number circle; key 12 / 8 radius 14. */
  stepRadius: 20,
  stepPadding: 14,
  stepGap: 12,
  stepCircle: 36,
  keyX: 12,
  keyY: 8,
  keyRadius: 14,
  /** "Your tasks" card: radius 20, 16 padding, 12 gap. */
  tasksPadding: 16,
  tasksGap: 12,
  /** Create plan: kind tiles 12 tall padding, radius 16, 6 gap, 8 apart, 24pt icon. */
  kindY: 12,
  kindRadius: 16,
  kindGap: 6,
  kindsGap: 8,
  kindIcon: 24,
  /** Fields: label to box 6; box 48 tall, radius 14, 16 across; From / To 10 apart. */
  fieldGap: 6,
  field: 48,
  fieldRadius: 14,
  fieldX: 16,
  fieldsRowGap: 10,
  /** "Who's coming?": 44pt faces 14 apart with a 2pt lime ring when going; name 6 below. */
  personAvatar: 44,
  personRing: 2,
  peopleGap: 14,
  personNameGap: 6,
  /** Settings card: radius 20, 4 vertical; rows 16 / 10, 12 gap. */
  settingsRadius: 20,
  settingsY: 4,
  settingX: 16,
  settingY: 10,
  /** Checklist rows: 16 / 13, 12 gap; 28pt assignee; Nudge / Assign key 10 / 6 radius 12. */
  taskX: 16,
  taskY: 13,
  taskGap: 12,
  assigneeAvatar: 28,
  nudgeX: 10,
  nudgeY: 6,
  nudgeRadius: 12,
  /** Bottom buttons: 52 tall (56 for the main one), radius 16, 10 apart. */
  button: 52,
  mainButton: 56,
  buttonRadius: 16,
  buttonGap: 10,
  /** Split payment: summary 16 / 20, 6 gap, progress 8 below the pill row; member rows 16 / 12, 40pt avatar. */
  splitX: 16,
  splitY: 20,
  splitGap: 6,
  splitProgressTop: 8,
  shareX: 16,
  shareY: 12,
  shareAvatar: 40,
  /** Custom amount field on a share row. */
  amountField: 112,
  /** Shortlist option rows (Plan detail while voting): 56pt photo radius 14. */
  optionPhoto: 56,
  optionPhotoRadius: 14,
  /** Checklist reminder: 9 AM on the due date (local notification). */
  reminderHour: 9,
} as const;

/**
 * v2 Group Trips (App Design 2: Group Trips tab 1977:4327, Tour detail
 * 2011:2582 / 2011:2435, Book seats 2012:2446, Seats booked 2012:2524, Trip
 * group (hosted) 2012:2588). Positions are measured in the 428 x 926 frame.
 */
export const v2Trips = {
  /** Groups tab, Group Trips: blocks 12 apart. */
  listGap: 12,
  /** "Your next trip": dark, radius 20, 12 padding and gap; 56pt photo radius 14. */
  nextRadius: 20,
  nextPadding: 12,
  nextGap: 12,
  nextPhoto: 56,
  nextPhotoRadius: 14,
  /** Trip card: white, radius 20; 120pt photo with the seats pill 12 in; body 16 / 14, 8 gap. */
  cardRadius: 20,
  cardPhoto: 120,
  cardPillInset: 12,
  cardX: 16,
  cardY: 14,
  cardGap: 8,
  runnerGap: 8,
  /** "View trip": dark, radius 14, 18 / 10. */
  viewX: 18,
  viewY: 10,
  viewRadius: 14,
  /** Tour detail cover: 400 tall; scrim 35% to 0 at 35% to 85%. Title block 20 above its bottom; pills 6 apart (6 tall padding). */
  cover: 400,
  coverScrim: { alphas: [0.35, 0, 0.85] as const, locations: [0, 0.35, 1] as const },
  coverBottom: 19,
  coverGap: 8,
  coverPillY: 6,
  coverTitleWidth: 360,
  topButtonsGap: 12,
  topIcon: 22,
  byStar: 14,
  byGap: 6,
  /** Content 20 below the cover, cards 12 apart. */
  contentTop: 20,
  /** Facts row: white tiles radius 16, 12 padding, 8 apart. */
  factRadius: 16,
  factPadding: 12,
  factsGap: 8,
  /** Cards: radius 22, 16 padding, 12 gap. */
  sectionRadius: 22,
  sectionPadding: 16,
  sectionGap: 12,
  /** Seats card faces: 28 with a 2pt ring, 10 before the caption. */
  facesGap: 10,
  /** Host card: 48pt dark tile radius 14; 8pt lime dot 6 before the line; 40pt chat button with a 20 icon. */
  hostTile: 48,
  hostTileRadius: 14,
  hostDot: 8,
  hostDotGap: 6,
  chatButton: 40,
  chatIcon: 20,
  /** Itinerary: 14pt dots, 2pt line below each but the last, text 12 beside. */
  dayDot: 14,
  dayLine: 2,
  dayGap: 12,
  /** "Add to a group plan": grey, radius 14, 16 / 12. */
  planButtonX: 16,
  planButtonY: 12,
  planButtonRadius: 14,
  /** Book seats: group row grey radius 16, 12 padding; 32pt faces. */
  groupRowRadius: 16,
  groupRowPadding: 12,
  groupFace: 32,
  groupFaceOverlap: 8,
  /** Seats stepper: 40pt buttons 14 apart. */
  stepper: 40,
  stepperGap: 14,
  /** Pay options: radius 18, 14 padding, 12 gap; tip radius 18, 16 / 14. */
  optionRadius: 18,
  optionPadding: 14,
  tipRadius: 18,
  /** Seats booked: orbits 320 x 198 and 230 x 143 (top 131 / 159), ticket at y200, faces 36 at y290, content at y370. */
  /** Figma's status bar: the art is laid out from below it (y minus 44). */
  bookedFrameTop: 44,
  bookedOuter: { width: 320, height: 198, top: 131 },
  bookedInner: { width: 230, height: 143, top: 159 },
  bookedTicketTop: 200,
  bookedFacesTop: 290,
  bookedFace: 36,
  bookedArt: 340,
  ticketPadding: 10,
  ticketPhoto: 56,
  ticketPhotoRadius: 14,
  ticketCheck: 32,
  bookedRowRadius: 18,
  bookedRowX: 14,
  bookedRowY: 12,
  remindX: 14,
  remindY: 8,
  remindRadius: 14,
  bookedRowsTop: 8,
  bookedRowsGap: 8,
  /** Trip group header: 44pt photo radius 14, 10 gap. */
  headPhoto: 44,
  headPhotoRadius: 14,
  headGap: 10,
  /** Update cards: radius 22, 16 padding, 10 gap; 36pt host tile radius 12. */
  updateTile: 36,
  updateTileRadius: 12,
  updateGap: 10,
  /** "What to bring" chips: 12 / 8, radius 16, 8 apart. */
  bringX: 12,
  bringY: 8,
  bringRadius: 16,
  bringGap: 8,
  /** Bottom composer: 48 tall field radius 24, 48pt lime button, 10 apart. */
  composer: 48,
  composerGap: 10,
  composerIcon: 22,
} as const;

/**
 * Adventure Quiz v2 (1981:3551): Intro 1981:3552, Statement 1981:3613, Picture
 * 1981:3674, Halfway 1982:3556, Building 1982:3605, Result 1982:3660, Does this
 * feel like you 1983:3559, All 16 types 1983:3637, Adventure stats 1983:3762,
 * Group personality 1983:3881.
 */
export const v2Quiz = {
  /** Type badge: a 135deg lime to green ring, the dark centre at 68% of the size. Grey ring in the 16 types grid. */
  badgeGradient: [palette.lime, palette.v2BadgeGlow] as const,
  badgeGradientStop: 0.5,
  badgeInner: 0.68,
  badgeIntro: 64,
  badgeIntroOverlap: 18,
  badgeResult: 132,
  badgeStats: 72,
  badgeOption: 48,
  badgeGrid: 44,
  badgeMember: 24,
  /** Intro: 520pt photo, scrim 35% to 35% at half to solid; "Later" white 18%, 14 / 10, radius 18. */
  introPhoto: 520,
  introScrim: { alphas: [0.35, 0.35, 1] as const, locations: [0, 0.5, 1] as const, color: palette.v2HeroScrim },
  laterFill: 'rgba(255,255,255,0.18)',
  laterX: 14,
  laterY: 10,
  laterRadius: 18,
  laterTop: 12,
  /** Badges at y300 (256 under the status bar), copy 24 below them (y388), 16 apart; stat tiles radius 18, 14 padding, 10 apart; 8pt lime dot. */
  introBadgesTop: 256,
  introBadgesToCopy: 24,
  introGap: 16,
  introTileRadius: 18,
  introTilePadding: 14,
  introTileGap: 10,
  introDot: 8,
  introDotGap: 10,
  /** Question header: progress 16 right of the back button, 6 down, 48 from the right edge. */
  progressLeft: 16,
  progressTop: 6,
  progressRight: 48,
  /** Back button bottom (y96) to the question (y140). */
  headerToQuestion: 44,
  /** Section pill: 12 / 6, radius 20. */
  pillX: 12,
  pillY: 6,
  /** Statement card: white, radius 28, 24 / 28, 16 gap. */
  cardRadius: 28,
  cardX: 24,
  cardY: 28,
  cardGap: 16,
  /** Agree scale: 40 below the card; circles 52 / 44 / 36 / 28, 2pt rings; labels 14 below. */
  scaleTop: 40,
  scaleSizes: [52, 44, 36, 28, 36, 44, 52] as const,
  scaleRing: 2,
  scaleLabelsGap: 14,
  /** "Up next": 48 below the scale, half opacity, radius 22, 20 / 18, 6 gap. */
  nextTop: 48,
  nextOpacity: 0.5,
  nextRadius: 22,
  nextX: 20,
  nextY: 18,
  nextGap: 6,
  /** Picture question: title block 8 gap, choices 20 below, 2 columns 12 apart; photo 200 on a 188 card, radius 22, label 14 in; 32pt check 12 in. */
  pictureTitleGap: 8,
  choicesTop: 20,
  choiceGap: 12,
  choicePhotoRatio: 200 / 188,
  choiceRadius: 22,
  choicePadding: 14,
  choiceCheck: 32,
  choiceCheckInset: 12,
  /** Halfway: 160pt ring at y150, 18 gap; hint radius 22, 18 padding, 12 gap; buttons 10 apart. */
  halfwayTop: 106,
  halfwayRing: 160,
  halfwayRingTextTop: 52,
  halfwayGap: 18,
  hintRadius: 22,
  hintPadding: 18,
  hintGap: 12,
  peekGap: 10,
  buttonsGap: 10,
  /** Building: 180pt ring at y170 with a 112 centre; 22 gap; steps card radius 22, 18 / 16, 10 gap; 26pt ticks, 12 gap. */
  buildingTop: 126,
  buildingRing: 180,
  buildingCentre: 112,
  buildingGap: 22,
  stepsX: 18,
  stepsY: 16,
  stepsGap: 10,
  stepTick: 26,
  stepTickRing: 2,
  stepGap: 12,
  /** Result hero: dark, bottom radius 32, 96 / 44 padding, 10 gap; white spectrums card 24 over it, radius 24, 20 padding, 16 gap. */
  heroRadius: 32,
  heroTop: 52,
  heroBottom: 44,
  heroGap: 10,
  heroPillGap: 6,
  spectrumsOverlap: 24,
  spectrumsRadius: 24,
  spectrumsPadding: 20,
  spectrumsGap: 16,
  /** Spectrum bar: labels 8 above, 10 tall track radius 5, 18pt white knob with a 3pt ring. */
  barGap: 8,
  bar: 10,
  barRadius: 5,
  knob: 18,
  knobRing: 3,
  /** Best for you: radius 24, 18 padding, 10 gap; chips 12 / 7, radius 16, 8 apart. */
  bestRadius: 24,
  bestPadding: 18,
  bestGap: 10,
  bestChipX: 12,
  bestChipY: 7,
  bestChipRadius: 16,
  bestChipGap: 8,
  shareX: 18,
  /** Does this feel like you: option radius 20, 16 / 14, 14 gap; adjust card 16 / 18, 16 gap; tip radius 14, 12 / 10; See all radius 20, 16 padding. */
  optionRadius: 20,
  optionX: 16,
  optionY: 14,
  optionGap: 14,
  adjustY: 18,
  tipRadius: 14,
  tipX: 12,
  tipY: 10,
  /** 16 types: chips 14 / 8 radius 18, 8 apart; grid 4 across, 10 apart, tiles 110 tall radius 18, 6 / 12, 6 gap. */
  filterX: 14,
  filterY: 8,
  filterRadius: 18,
  filterGap: 8,
  gridTop: 19,
  gridGap: 10,
  gridColumns: 4,
  tileHeight: 110,
  tileRadius: 18,
  tileX: 6,
  tileY: 12,
  tileGap: 6,
  /** Adventure stats: badge card radius 24, 18 padding, 16 gap; badge row 14 gap; level row 4 / 6; counters radius 18, 16 / 14. */
  statsRadius: 24,
  statsPadding: 18,
  statsGap: 16,
  statsBadgeGap: 14,
  statsLevelGap: 4,
  counterRadius: 18,
  counterX: 16,
  counterY: 14,
  /** Group personality: dark card 18 / 20, 14 gap; 52pt faces with the badge at 34, 14 apart; mix card 18, 12 gap, rows 6; note radius 18, 16 / 14. */
  groupX: 18,
  groupY: 20,
  groupGap: 14,
  face: 52,
  faceFrame: 56,
  faceBadgeAt: 34,
  facesGap: 14,
  mixPadding: 18,
  mixGap: 12,
  mixRowGap: 6,
  mixBar: 8,
  mixBarRadius: 4,
  noteRadius: 18,
  noteX: 16,
  noteY: 14,
} as const;

/**
 * Menu (Phase 11a, section "Menu" 2013:2388): Menu 2013:2625 / full scroll 2013:2389.
 * Positions are measured in the 428 x 926 frame.
 */
export const v2Menu = {
  /** Bell key: 44pt white circle with a 22pt icon; 10pt orange dot 6 from the top, 4 from the right. */
  bellIcon: 22,
  bellDotTop: 6,
  bellDotRight: 4,
  /** Header bottom (y96) to the profile card (y116), and between sections. */
  contentTop: 20,
  contentGap: 20,
  /** Profile card: dark, radius 24, 16 padding, 14 gap; 56pt photo with a 2pt lime ring, 12 to the name. */
  cardRadius: 24,
  cardPadding: 16,
  cardGap: 14,
  photo: 56,
  photoRing: 2,
  cardRowGap: 12,
  /** Adventure badge row: dark grey, radius 16, 12 padding, 12 gap; 40pt lime tile radius 12; "View stats" 12 / 8 radius 12. */
  badgeRadius: 16,
  badgePadding: 12,
  badgeTile: 40,
  badgeTileRadius: 12,
  statsX: 12,
  statsY: 8,
  statsRadius: 12,
  /** Quick tiles: 10 apart, white radius 20, 14 padding, 8 gap; 36pt soft lime circle with an 18pt icon. */
  tilesGap: 10,
  tileRadius: 20,
  tilePadding: 14,
  tileGap: 8,
  tileIconCircle: 36,
  tileIcon: 18,
  /** Groups: title 8 above the white list; rows have a 40pt grey circle with a 20pt icon. */
  groupGap: 8,
  rowIconCircle: 40,
  rowIcon: 20,
  /** Count and "New" pills on rows: 10 / 6, radius 20. */
  countX: 10,
  countY: 6,
  countRadius: 20,
} as const;

/** Account screens (Phase 11a): Profile 2014:2534, Personal information 2014:2617, Notifications 2014:2703. */
export const v2Account = {
  /** Profile: cards radius 22, 16 padding, 12 gap; 72pt photo, 14 to the name block (4 gap); pills grey 10 / 6. */
  cardRadius: 22,
  cardPadding: 16,
  cardGap: 12,
  photo: 72,
  photoGap: 14,
  nameGap: 4,
  pillGap: 6,
  pillX: 10,
  pillY: 6,
  pillRadius: 20,
  /** Verify card: soft lime, 16 / 14, 12 gap; dark key 14 / 10 radius 14. */
  verifyX: 16,
  verifyY: 14,
  verifyKeyX: 14,
  verifyKeyY: 10,
  verifyKeyRadius: 14,
  /** Type card: 52pt lime tile radius 16; mini bars 6 tall (radius 3), 14pt lime knob, labels 6 above. */
  typeTile: 52,
  typeTileRadius: 16,
  miniBar: 6,
  miniBarRadius: 3,
  miniKnob: 14,
  miniLabelGap: 6,
  /** Over the photo while it uploads: dark at 50%. */
  uploadScrim: 'rgba(19,22,23,0.5)',
} as const;

/** Kept screens restyled in v2 (no frames): Verify identity slots (64pt photo tile, radius 16) and Membership cards (44pt logo tile). */
export const v2Kept = {
  slotThumb: 64,
  slotThumbRadius: 16,
  slotIcon: 22,
  logo: 44,
  logoRadius: 12,
} as const;

/** Menu extras and support (Phase 11b): Offers, Invite friends, Privacy and sharing, Get help, Feedback, Follow us, List your business, Legal. */
export const v2MenuExtras = {
  /** Offers (2015:2738): lime hero 18 padding radius 24, 8 gap; dark "Book now" key 16 / 10 radius 14. */
  heroPadding: 18,
  heroRadius: 24,
  heroGap: 8,
  heroKeyX: 16,
  heroKeyY: 10,
  heroKeyRadius: 14,
  /** Coupon cards: white, 14 padding, radius 22, 12 gap; dashed code box 10 padding radius 12 (1.2 border); "Apply" 12 / 8 radius 12. */
  couponPadding: 14,
  couponRadius: 22,
  couponGap: 12,
  codePadding: 10,
  codeRadius: 12,
  codeBorder: 1.2,
  keyX: 12,
  keyY: 8,
  keyRadius: 12,
  /** Invite friends (2015:2796): link box 14 / 12 radius 14 (10 gap); share keys 44 tall radius 22, 10 apart; stats 14 / 12 radius 18; 40pt initials. */
  linkX: 14,
  linkY: 12,
  linkRadius: 14,
  linkGap: 10,
  share: 44,
  shareGap: 10,
  statX: 14,
  statY: 12,
  statRadius: 18,
  initials: 40,
  /** Privacy and sharing (2015:2876): rows 8 tall padding, 12 gap. */
  settingY: 8,
  /** Get help (2016:2560): chips 12 / 8, 8 apart; FAQ card 16 / 6, items 14 tall padding, 8 to the answer; contact tile 44 with a 22pt icon. */
  chipX: 12,
  chipY: 8,
  chipGap: 8,
  faqX: 16,
  faqY: 6,
  faqItemY: 14,
  faqAnswerGap: 8,
  divider: 1,
  contactTile: 44,
  contactIcon: 22,
  /** Give us feedback (2016:2638): rating keys 52 tall radius 16, 8 apart; message box 140 tall, 16 padding, radius 16, 1.5 border; screenshot row 14 / 12 radius 16. */
  rating: 52,
  ratingRadius: 16,
  ratingGap: 8,
  message: 140,
  messagePadding: 16,
  messageRadius: 16,
  messageBorder: 1.5,
  attachX: 14,
  attachY: 12,
  attachRadius: 16,
  attachThumb: 48,
  /** Feedback sent (2016:2703): dashed rings 300 and 220, lime 110 tile radius 34, art 170 below the status bar, text 12 apart. */
  ringOuter: 300,
  ringInner: 220,
  doneTile: 110,
  doneTileRadius: 34,
  doneArtTop: 126,
  doneTextTop: 50,
  /** Follow us (2016:2738): rows 12 tall padding, 20pt Facebook icon. */
  followY: 12,
  followIcon: 20,
  /** List your business: design box for the art, offsets inside it (frame x40 / y150). */
  artBoxWidth: 348,
  ringOuterX: 4,
  ringInnerX: 59,
  ringInnerY: 35,
  statCardX: 64,
  statCardY: 20,
  photoLargeY: 50,
  photoSmallX: 296,
  photoSmallY: 20,
  bookingChipX: 192,
  bookingChipY: 150,
  /** Back button bottom to the art (y96 to y150) and the art to the text (y350 to y380). */
  artTop: 54,
  artBottom: 30,
  /** List your business (2016:2811): rings 340 x 200 and 230 x 130; dark card 220 wide, 14 padding, radius 20, 6 gap; photos 64 (radius 18) and 52 (white 3 border); chip 12 / 8 radius 14 with an 8pt dot; features 14 / 12 radius 18, 28pt check radius 14. */
  artWidth: 340,
  artHeight: 200,
  ringInnerWidth: 230,
  ringInnerHeight: 130,
  statCardWidth: 220,
  statCardPadding: 14,
  statCardRadius: 20,
  statCardGap: 6,
  photoLarge: 64,
  photoLargeRadius: 18,
  photoSmall: 52,
  photoBorder: 3,
  chipRadius: 14,
  dot: 8,
  featureGap: 8,
  featureX: 14,
  featureY: 12,
  featureRadius: 18,
  check: 28,
  checkRadius: 14,
  /** Legal (2016:2875): one white card, 18 padding, radius 22, sections 16 apart, 6 under a heading. */
  legalPadding: 18,
  legalGap: 16,
  legalHeadingGap: 6,
  /** List bullets in legal text: 4pt dot, 9 down to sit on the first line (Medium 14, 21 tall). */
  legalBullet: 4,
  legalBulletTop: 9,
} as const;

/** Personal information (2014:2617): fields 48 tall, grey, radius 14, 14 across; labels 6 above; names 10 apart; rows 6 tall padding; grey keys 12 / 8 radius 14. */
export const v2PersonalInfo = {
  field: 48,
  fieldX: 14,
  fieldRadius: 14,
  labelGap: 6,
  namesGap: 10,
  pronounGap: 8,
  rowY: 6,
  keyX: 12,
  keyY: 8,
  keyRadius: 14,
  /** Bio box: 96 tall, 12 down. */
  bio: 96,
  bioY: 12,
} as const;

/** Notifications (2014:2703): cards radius 20, 12 padding, 12 gap; 44pt tile radius 12; 8pt unread dot; "Vote now" 12 / 8 radius 12; read cards grey with a 1pt line. */
export const v2Notifications = {
  cardRadius: 20,
  cardPadding: 12,
  cardGap: 12,
  tile: 44,
  tileRadius: 12,
  textGap: 4,
  metaGap: 6,
  dot: 8,
  actionX: 12,
  actionY: 8,
  actionRadius: 12,
  readBorder: 1,
  /** Filter chips: 10 / 6, 8 apart (white, dark when on). */
  chipX: 10,
  chipY: 6,
  chipGap: 8,
} as const;

/** Wallet (2014:2779): balance card dark radius 22, 16 padding, 12 gap; Add money / Withdraw 48 tall pills 10 apart; transaction tiles 40 radius 12. */
export const v2Wallet = {
  cardRadius: 22,
  cardPadding: 16,
  cardGap: 12,
  action: 48,
  actionsGap: 10,
  tile: 40,
  tileRadius: 12,
  periodX: 10,
  periodY: 6,
  /** Add money: quick amounts 14 / 8 radius 18, 8 apart. */
  quickX: 14,
  quickY: 8,
  quickRadius: 18,
  quickGap: 8,
} as const;

/** Payment methods (2015:2542, empty 2015:2615) and Add card (2015:2675). */
export const v2PaymentMethods = {
  /** Default card visual and the Add card preview: radius 24, 20 padding, 28 gap. */
  visualRadius: 24,
  visualPadding: 20,
  visualGap: 28,
  logoWidth: 35,
  logoHeight: 28,
  /** "+ Add payment method": 1.5pt dashed line, radius 22, 16 padding. */
  addBorder: 1.5,
  addColor: palette.v2AddDashed,
  addRadius: 22,
  addPadding: 16,
  /** Empty card: radius 24, 24 / 32, 14 gap; 64pt lime tile radius 20 with a 28pt icon. Choice rows 8 / 12. */
  emptyRadius: 24,
  emptyX: 24,
  emptyY: 32,
  emptyGap: 14,
  emptyTile: 64,
  emptyTileRadius: 20,
  emptyIcon: 28,
  choiceY: 12,
  /** Add card: labels 8 above the fields; default toggle 10 to its label; lock note 16pt icon, 8 gap. */
  fieldGap: 8,
  toggleGap: 10,
  lockIcon: 16,
  lockGap: 8,
} as const;

/** Recommend a place (2010:2451): Type, Details, Category sheet, Thanks. */
export const v2Recommend = {
  /** Title to subtitle 6; content blocks 16 apart. */
  titleGap: 6,
  gap: 16,
  /** Type options (2010:2485): 14 padding, 14 gap, radius 22; 64pt photo (radius 16 for a business, round for a solo pro). */
  optionPadding: 14,
  optionGap: 14,
  optionRadius: 22,
  optionPhoto: 64,
  optionPhotoRadius: 16,
  optionTextGap: 4,
  /** Reward note: lime soft, 16 / 14, radius 18. */
  noteX: 16,
  noteY: 14,
  noteRadius: 18,
  /** Details: "Business" pill 12 / 7 radius 20; label to field 8, label to "Optional" 6; Why you love it 110 tall. */
  typePillX: 12,
  typePillY: 7,
  typePillRadius: 20,
  labelGap: 8,
  optionalGap: 6,
  noteHeight: 110,
  /** Category sheet chips 8 apart. */
  chipGap: 8,
  /** Thanks card (2010:2694): 10 padding and gap, radius 20; 52pt photo radius 14; 28pt lime tick. */
  cardPadding: 10,
  cardGap: 10,
  cardRadius: 20,
  cardPhoto: 52,
  cardPhotoRadius: 14,
  cardTick: 28,
  /** Thanks buttons 10 apart. */
  buttonGap: 10,
} as const;

/** Voice note bubble in chats (Chat with provider 1996:3638): 220 x 56 pill, 36pt play key. */
export const v2VoiceNote = {
  width: 220,
  height: 56,
  radius: 28,
  /** The corner that points at the sender. */
  tailMine: 4,
  tailTheirs: 5,
  paddingX: 10,
  gap: 10,
  play: 36,
  /** Play triangle (7 / 11) nudged 3 right; pause bars 4 x 13, 4 apart. */
  triangleHalf: 7,
  triangleWidth: 11,
  triangleNudge: 3,
  pauseBarWidth: 4,
  pauseBarHeight: 13,
  pauseGap: 4,
  pauseRadius: 1,
  track: 4,
  mic: 16,
} as const;
