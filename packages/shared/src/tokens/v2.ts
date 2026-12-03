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
  /** Placeholders and faint captions. Secondary / S Tint 3. */
  subtle: palette.nearBlackTint3,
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
} as const;

/** v2 shadow for floating cards (onboarding / success "floating cards": 0 12 16, 10%). */
export const v2Shadows = {
  float: { shadowColor: palette.nearBlack, shadowOffset: { width: 0, height: 12 }, shadowOpacity: 0.1, shadowRadius: 16, elevation: 6 },
} as const;

/** v2 interaction opacities (not drawn in Figma; shared so every component matches). */
export const v2Opacity = {
  pressed: 0.85,
  disabled: 0.4,
} as const;
