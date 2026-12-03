import { v2Colors, v2FontFamilyByWeight, v2TextStyles, type V2ColorToken, type V2TextStyleToken } from '@moment/shared';
import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';

export interface V2TextProps extends RNTextProps {
  /** Figma text style on App Design 2. Defaults to body14. */
  variant?: V2TextStyleToken;
  color?: V2ColorToken;
  align?: TextStyle['textAlign'];
}

const HEADINGS: ReadonlySet<V2TextStyleToken> = new Set(['h1', 'h2', 'h3', 'h4']);

/** Resolved React Native style for a v2 text style (for places that cannot use <V2Text>). */
export function v2TextStyle(variant: V2TextStyleToken): TextStyle {
  const t = v2TextStyles[variant];
  return {
    fontFamily: v2FontFamilyByWeight[t.fontWeight],
    fontSize: t.fontSize,
    lineHeight: t.fontSize * t.lineHeight,
    letterSpacing: t.letterSpacing,
  };
}

/** Manrope text in a v2 style and colour. Use this in v2 screens instead of React Native's Text. */
export function V2Text({ variant = 'body14', color = 'text', align, style, ...rest }: V2TextProps) {
  return (
    <RNText
      {...rest}
      accessibilityRole={rest.accessibilityRole ?? (HEADINGS.has(variant) ? 'header' : undefined)}
      style={[v2TextStyle(variant), { color: v2Colors[color], textAlign: align }, style]}
    />
  );
}
