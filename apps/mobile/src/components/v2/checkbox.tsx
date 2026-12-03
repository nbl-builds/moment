import { v2Colors, v2Opacity, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { V2Text } from './text';

const BORDER = v2Sizes.border;

/**
 * sm (22, radius 7): form opt-ins ("Send me deals", 2009:3162).
 * md (24, radius 8): option lists; checked is lime with a dark tick (Language sheet 2003:3952).
 * lg (26, radius 8): checklists; white when empty, dark with a lime tick when checked (1974:4044).
 */
export type CheckboxSize = 'sm' | 'md' | 'lg';

export interface CheckboxProps {
  checked: boolean;
  onChange?: (checked: boolean) => void;
  size?: CheckboxSize;
  /** Inline label to the right (Medium 12, muted), for form opt-ins. */
  label?: ReactNode;
  accessibilityLabel?: string;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

const BOX: Record<CheckboxSize, { size: number; radius: number }> = {
  sm: { size: v2Sizes.checkboxSm, radius: v2Radii.checkboxSm },
  md: { size: v2Sizes.checkbox, radius: v2Radii.checkbox },
  lg: { size: v2Sizes.checkboxLg, radius: v2Radii.checkbox },
};

/** The box alone (no press handling), for rows that handle the press themselves. */
export function CheckboxBox({ checked, size = 'md' }: { checked: boolean; size?: CheckboxSize }) {
  const box = BOX[size];
  const checklist = size === 'lg';
  return (
    <View
      style={[
        styles.box,
        { width: box.size, height: box.size, borderRadius: box.radius },
        checklist ? styles.checklistEmpty : null,
        checked && {
          borderColor: 'transparent',
          backgroundColor: checklist ? v2Colors.dark : v2Colors.lime,
        },
      ]}
    >
      {checked ? (
        <V2Text variant="body14Bold" color={checklist ? 'lime' : 'dark'} accessible={false}>
          ✓
        </V2Text>
      ) : null}
    </View>
  );
}

/** v2 checkbox. Ticks are a Bold 14 "✓", as in Figma. */
export function Checkbox({ checked, onChange, size = 'sm', label, accessibilityLabel, disabled, style }: CheckboxProps) {
  return (
    <Pressable
      onPress={() => onChange?.(!checked)}
      disabled={disabled || !onChange}
      hitSlop={8}
      accessibilityRole="checkbox"
      accessibilityLabel={accessibilityLabel ?? (typeof label === 'string' ? label : undefined)}
      accessibilityState={{ checked, disabled }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed, disabled && styles.disabled, style]}
    >
      <CheckboxBox checked={checked} size={size} />
      {typeof label === 'string' ? (
        <V2Text variant="body12Medium" color="muted" style={styles.label}>
          {label}
        </V2Text>
      ) : (
        label
      )}
    </Pressable>
  );
}

export interface CheckRowProps {
  label: string;
  checked: boolean;
  onPress: () => void;
}

/** Option row with a checkbox (Language sheet 2003:3952): radius 16, dark with a white label when checked. */
export function CheckRow({ label, checked, onPress }: CheckRowProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked }}
      style={({ pressed }) => [styles.option, { backgroundColor: checked ? v2Colors.dark : v2Colors.bg }, pressed && styles.pressed]}
    >
      <V2Text variant="body15Bold" color={checked ? 'textOnDark' : 'dark'} style={styles.label}>
        {label}
      </V2Text>
      <CheckboxBox checked={checked} size="md" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: v2Space.checkGap },
  box: {
    borderWidth: BORDER,
    borderColor: v2Colors.checkBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checklistEmpty: {
    backgroundColor: v2Colors.card,
    borderColor: v2Colors.subtle,
  },
  label: { flex: 1 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.rowGap,
    paddingHorizontal: v2Space.bannerX,
    paddingVertical: v2Space.bannerY,
    borderRadius: v2Radii.field,
  },
  pressed: { opacity: v2Opacity.pressed },
  disabled: { opacity: v2Opacity.disabled },
});
