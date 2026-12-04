import { buttonIcon, colors, v2Colors, type ColorToken, type V2ColorToken } from '@moment/shared';
import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { icons, type IconName } from './icons';

export interface IconProps {
  name: IconName;
  /** Icon box size. Defaults to 24 (the Figma icon grid). */
  size?: number;
  /** Tint. Ignored for multi-colour marks such as Google. Defaults to the SVG's own colour. */
  color?: ColorToken;
  /** v2 tint (mobile v2 screens). Takes precedence over `color`. */
  v2Color?: V2ColorToken;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/** An icon from the Figma-exported set in `icons.ts`, tinted with a colour token. */
export function Icon({ name, size = buttonIcon.size, color, v2Color, style, accessibilityLabel }: IconProps) {
  const def = icons[name];
  const scale = size / buttonIcon.size;
  const glyph = 'glyph' in def ? def.glyph : undefined;
  const multicolor = 'multicolor' in def && def.multicolor;
  const tint = multicolor ? undefined : v2Color ? v2Colors[v2Color] : color ? colors[color] : undefined;

  return (
    <View
      style={[styles.box, { width: size, height: size }, style]}
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole={accessibilityLabel ? 'image' : undefined}
    >
      <Image
        source={def.source}
        style={glyph ? { width: glyph.width * scale, height: glyph.height * scale } : { width: size, height: size }}
        contentFit="contain"
        tintColor={tint}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
