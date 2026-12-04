import { v2Colors, v2Opacity, v2Radii, v2Search, v2Sizes, v2Space } from '@moment/shared';
import { useState, type ComponentRef, type Ref } from 'react';
import { Pressable, StyleSheet, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { Icon } from '../ui/icon';
import { V2Text, v2TextStyle } from './text';

export interface SearchFieldProps extends Omit<TextInputProps, 'style' | 'placeholderTextColor' | 'editable'> {
  /**
   * `header`: white, 48 tall, radius 24, dark border while typing (Search 2003:2947).
   * `sheet`: grey, 52 tall, radius 26 (Where sheet 2003:3554).
   * `card`: white, 52 tall, radius 26 (Get help 2016:2590).
   */
  variant?: 'header' | 'sheet' | 'card';
  /** Shows the round clear key while there is text. */
  onClear?: () => void;
  /** Read-only: the field is a button showing `value` (Results 2003:3033). */
  onPressField?: () => void;
  style?: StyleProp<ViewStyle>;
  ref?: Ref<ComponentRef<typeof TextInput>>;
}

/** v2 search field: 20pt search icon, Medium 14 text, optional 24pt clear key. */
export function SearchField({ variant = 'header', onClear, onPressField, value, placeholder, style, ref, onFocus, onBlur, ...input }: SearchFieldProps) {
  const [focused, setFocused] = useState(false);
  const header = variant === 'header';
  const shape = [
    styles.field,
    header ? styles.header : variant === 'card' ? styles.card : styles.sheet,
    header && focused && styles.focused,
    style,
  ];
  const clear =
    onClear && value ? (
      <Pressable onPress={onClear} hitSlop={10} accessibilityRole="button" accessibilityLabel="Clear search" style={styles.clear}>
        <Icon name="v2-plus-sm" size={v2Search.clearIcon} v2Color="dark" style={styles.cross} />
      </Pressable>
    ) : null;
  const icon = <Icon name="v2-search" size={v2Sizes.fieldIcon} v2Color="dark" />;

  if (onPressField) {
    return (
      <View style={shape}>
        <Pressable
          onPress={onPressField}
          accessibilityRole="search"
          accessibilityLabel={value ? `Search: ${value}. Tap to change` : placeholder}
          style={({ pressed }) => [styles.pressRow, pressed && styles.pressed]}
        >
          {icon}
          <V2Text variant="body14Medium" color={value ? 'dark' : 'muted'} numberOfLines={1} style={styles.flex}>
            {value || placeholder}
          </V2Text>
        </Pressable>
        {clear}
      </View>
    );
  }

  return (
    <View style={shape}>
      {icon}
      <TextInput
        ref={ref}
        {...input}
        value={value}
        placeholder={placeholder}
        placeholderTextColor={v2Colors.muted}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={styles.input}
      />
      {clear}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.fieldIconGap,
    paddingHorizontal: v2Space.fieldX,
    borderWidth: v2Sizes.border,
    borderColor: 'transparent',
  },
  header: { height: v2Search.fieldHeight, borderRadius: v2Search.fieldRadius, backgroundColor: v2Colors.card },
  sheet: { height: v2Search.sheetFieldHeight, borderRadius: v2Search.sheetFieldRadius, backgroundColor: v2Colors.bg },
  card: { height: v2Search.sheetFieldHeight, borderRadius: v2Search.sheetFieldRadius, backgroundColor: v2Colors.card },
  focused: { borderColor: v2Colors.dark },
  input: {
    ...v2TextStyle('body14Medium'),
    color: v2Colors.dark,
    flex: 1,
    height: '100%',
    lineHeight: undefined,
    paddingVertical: 0,
  },
  pressRow: { flex: 1, height: '100%', flexDirection: 'row', alignItems: 'center', gap: v2Space.fieldIconGap },
  flex: { flex: 1 },
  clear: {
    width: v2Search.clearKey,
    height: v2Search.clearKey,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cross: { transform: [{ rotate: '45deg' }] },
  pressed: { opacity: v2Opacity.pressed },
});
