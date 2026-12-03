import { v2Space } from '@moment/shared';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { V2Text } from './text';

export interface PageTitleProps {
  title: string;
  /** Optional grey line under the title (Medium 14, muted). */
  subtitle?: string;
  /** Adds the 16pt gap used when the title sits under a back button. Default true. */
  belowBackButton?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** v2 page title: left-aligned Mobile H2, optional subtitle, 20pt before the content (Figma 2015:2570). */
export function PageTitle({ title, subtitle, belowBackButton = true, style }: PageTitleProps) {
  return (
    <View style={[belowBackButton && styles.top, styles.block, style]}>
      <V2Text variant="h2" color="dark">
        {title}
      </V2Text>
      {subtitle ? (
        <V2Text variant="body14Medium" color="muted">
          {subtitle}
        </V2Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { marginTop: v2Space.titleTop },
  block: { gap: v2Space.titleSubtitle, marginBottom: v2Space.titleBottom },
});
