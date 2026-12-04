import { v2BucketList, v2Colors, v2Opacity, v2Radii } from '@moment/shared';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon, type IconName } from '@/components/ui';
import { V2Text } from '@/components/v2';

const B = v2BucketList;

export interface OptionRowProps {
  icon: IconName;
  title: string;
  subtitle?: string;
  onPress: () => void;
  /** Delete list (2000:4314): soft orange circle, orange label, no ›. */
  destructive?: boolean;
}

/**
 * Sheet option (Save: choose 2000:3404, List options 2000:4278): grey row,
 * radius 18, 14 padding, 12 gap; 40pt white circle with a 20pt icon, Bold 15
 * title, Medium 12 muted line and a ›.
 */
export function OptionRow({ icon, title, subtitle, onPress, destructive }: OptionRowProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={subtitle ? `${title}, ${subtitle}` : title}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={[styles.circle, { backgroundColor: destructive ? v2Colors.orangeSoft : v2Colors.card }]}>
        <Icon name={icon} size={B.optionIcon} v2Color={destructive ? 'orangeText' : 'dark'} />
      </View>
      <View style={styles.text}>
        <V2Text variant="body15Bold" color={destructive ? 'orangeText' : 'dark'}>
          {title}
        </V2Text>
        {subtitle ? (
          <V2Text variant="body12Medium" color="muted">
            {subtitle}
          </V2Text>
        ) : null}
      </View>
      {destructive ? null : (
        <V2Text variant="h4" color="muted" accessible={false}>
          ›
        </V2Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: B.optionGap,
    padding: B.optionPadding,
    borderRadius: v2Radii.row,
    backgroundColor: v2Colors.bg,
  },
  pressed: { opacity: v2Opacity.pressed },
  circle: {
    width: B.optionCircle,
    height: B.optionCircle,
    borderRadius: v2Radii.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, gap: B.optionTextGap },
});
