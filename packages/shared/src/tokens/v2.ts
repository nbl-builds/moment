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
