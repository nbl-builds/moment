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
  button: 56,
  /** Side-by-side buttons (Reschedule / Cancel booking). */
  buttonCompact: 52,
  rowTileWidth: 44,
  rowTileHeight: 32,
  segmented: 52,
  field: 56,
  fieldIcon: 20,
  strength: 4,
  otpCell: 64,
  toggleWidth: 52,
  toggleHeight: 32,
  toggleKnob: 26,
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
  /** Hairline dividers (nav bar top edge). */
  divider: 1,
  /** Field, OTP cell, checkbox and radio borders. */
  border: 1.5,
  avatarOverlapSm: 7,
  avatarOverlap: 8,
  avatarOverlapLg: 9,
  /** Bottom space a scrolling screen leaves so its last card clears a sticky action bar. */
  stickyBarSpace: 96,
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
export const v2Scrim = {
  colors: [0, 0.1, 0.92] as const,
  locations: [0, 0.35, 1] as const,
} as const;
