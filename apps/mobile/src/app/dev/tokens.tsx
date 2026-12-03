import {
  radii,
  spacing,
  v2Colors,
  v2FontFamilyByWeight,
  v2TextStyles,
  type V2ColorToken,
  type V2TextStyleToken,
} from '@moment/shared';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View, type TextStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * TEMPORARY dev screen (mobile v2, Phase 1): every v2 colour swatch and text
 * style, to check on a phone. Reached from the "Tokens" pill (development
 * bundles only). Delete with that pill once the v2 Components screen exists.
 */

/** A resolved React Native style for a v2 text style. */
function v2Text(token: V2TextStyleToken): TextStyle {
  const t = v2TextStyles[token];
  return {
    fontFamily: v2FontFamilyByWeight[t.fontWeight],
    fontSize: t.fontSize,
    lineHeight: t.fontSize * t.lineHeight,
    letterSpacing: t.letterSpacing,
  };
}

const WEIGHT_NAMES: Record<string, string> = { '400': 'Regular', '500': 'Medium', '600': 'SemiBold', '700': 'Bold', '800': 'ExtraBold' };

/** Swatches with a dark fill get light labels. */
const DARK_SWATCHES: ReadonlySet<V2ColorToken> = new Set(['dark', 'darkRaised', 'muted', 'text', 'orangeText', 'subtle', 'orange']);

export default function DevTokensScreen() {
  const insets = useSafeAreaInsets();
  const colorTokens = Object.keys(v2Colors) as V2ColorToken[];
  const textTokens = Object.keys(v2TextStyles) as V2TextStyleToken[];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{ paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xxxl, paddingHorizontal: spacing.lg }}
    >
      <Pressable onPress={() => router.back()} accessibilityRole="button" style={styles.back}>
        <Text style={[v2Text('body14Bold'), { color: v2Colors.text }]}>Back</Text>
      </Pressable>

      <Text style={[v2Text('h2'), styles.title]}>v2 tokens</Text>
      <Text style={[v2Text('body14'), { color: v2Colors.muted }]}>Temporary dev screen. Colours and Manrope text styles from App Design 2.</Text>

      <Text style={[v2Text('h4'), styles.section]}>Colours</Text>
      <View style={styles.grid}>
        {colorTokens.map((token) => {
          const onFill = DARK_SWATCHES.has(token) ? v2Colors.textOnDark : v2Colors.text;
          return (
            <View key={token} style={styles.swatchCard}>
              <View style={[styles.swatch, { backgroundColor: v2Colors[token] }]}>
                <Text style={[v2Text('body12Bold'), { color: onFill }]}>Aa</Text>
              </View>
              <Text style={[v2Text('body14Bold'), { color: v2Colors.text }]}>{token}</Text>
              <Text style={[v2Text('body12Medium'), { color: v2Colors.muted }]}>{v2Colors[token]}</Text>
            </View>
          );
        })}
      </View>

      <Text style={[v2Text('h4'), styles.section]}>Text styles</Text>
      <View style={styles.card}>
        {textTokens.map((token, i) => {
          const t = v2TextStyles[token];
          return (
            <View key={token} style={[styles.textRow, i > 0 && styles.divider]}>
              <Text style={[v2Text(token), { color: v2Colors.text }]}>The quick brown fox</Text>
              <Text style={[v2Text('body12Medium'), { color: v2Colors.muted }]}>
                {token} · {t.fontSize} / {t.lineHeight.toFixed(1)} · {WEIGHT_NAMES[t.fontWeight]}
              </Text>
            </View>
          );
        })}
      </View>

      <Text style={[v2Text('h4'), styles.section]}>On dark</Text>
      <View style={styles.darkCard}>
        <Text style={[v2Text('h3'), { color: v2Colors.textOnDark }]}>Hero card title</Text>
        <Text style={[v2Text('body14'), { color: v2Colors.mutedOnDark }]}>Secondary text on dark uses mutedOnDark.</Text>
        <View style={styles.raised}>
          <Text style={[v2Text('body14SemiBold'), { color: v2Colors.textOnDark }]}>darkRaised item</Text>
        </View>
        <View style={styles.limeButton}>
          <Text style={[v2Text('body16Bold'), { color: v2Colors.dark }]}>Lime action</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  back: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    backgroundColor: v2Colors.card,
    marginBottom: spacing.lg,
  },
  title: { color: v2Colors.text, marginBottom: spacing.xs },
  section: { color: v2Colors.text, marginTop: spacing.xl, marginBottom: spacing.md },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  swatchCard: { width: '47%', flexGrow: 1, backgroundColor: v2Colors.card, borderRadius: radii.xl, padding: spacing.md, gap: spacing.xxs },
  swatch: {
    height: 72,
    borderRadius: radii.lg,
    marginBottom: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: v2Colors.mutedOnDark,
  },
  card: { backgroundColor: v2Colors.card, borderRadius: radii.xl, paddingHorizontal: spacing.lg },
  textRow: { paddingVertical: spacing.md, gap: spacing.xxs },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: v2Colors.mutedOnDark },
  darkCard: { backgroundColor: v2Colors.dark, borderRadius: radii.xl, padding: spacing.xl, gap: spacing.md },
  raised: { backgroundColor: v2Colors.darkRaised, borderRadius: radii.lg, padding: spacing.md },
  limeButton: { backgroundColor: v2Colors.lime, borderRadius: radii.pill, paddingVertical: spacing.lg, alignItems: 'center' },
});
