import { v2Space } from '@moment/shared';
import type { ReactNode } from 'react';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Button } from './button';
import { Card } from './card';
import { V2Text } from './text';

export interface EmptyStateProps {
  title: string;
  body?: string;
  /** Artwork above the title (e.g. the tilted photo stack on Bookings empty, 1995:3348). */
  art?: ReactNode;
  action?: { label: string; onPress: () => void };
  style?: StyleProp<ViewStyle>;
}

/** v2 empty state: white card, radius 24, 28 / 20 padding, centred H3 title, muted body, dark button (Figma 1995:3347). */
export function EmptyState({ title, body, art, action, style }: EmptyStateProps) {
  return (
    <Card size="large" padding={0} style={[styles.card, style]}>
      {art}
      <V2Text variant="h3" color="dark" align="center">
        {title}
      </V2Text>
      {body ? (
        <V2Text variant="body14Medium" color="muted" align="center">
          {body}
        </V2Text>
      ) : null}
      {action ? <Button label={action.label} onPress={action.onPress} variant="dark" /> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: v2Space.emptyGap,
    paddingHorizontal: v2Space.emptyX,
    paddingVertical: v2Space.emptyY,
  },
});
