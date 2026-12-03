import { v2Colors, v2Radii, v2Search } from '@moment/shared';
import { StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { Button, V2Text } from '@/components/v2';

export interface NoResultsProps {
  title: string;
  body: string;
  /** Lime-on-dark main action ("Recommend a place", or "Try again" on errors). */
  action: { label: string; onPress: () => void };
  /** Grey second action ("Clear filters"), only when filters are set. */
  secondary?: { label: string; onPress: () => void };
}

/** No results (2003:3162): white card, radius 24, 24 / 32 padding, soft lime search badge, H3 title. */
export function NoResults({ title, body, action, secondary }: NoResultsProps) {
  return (
    <View style={styles.card}>
      <View style={styles.badge}>
        <Icon name="v2-search" size={v2Search.emptyIcon} v2Color="dark" />
      </View>
      <V2Text variant="h3" color="dark" align="center">
        {title}
      </V2Text>
      <V2Text variant="body14Medium" color="muted" align="center">
        {body}
      </V2Text>
      <Button label={action.label} onPress={action.onPress} variant="dark" style={styles.button} />
      {secondary ? <Button label={secondary.label} onPress={secondary.onPress} variant="grey" style={styles.button} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: v2Search.resultGap,
    paddingHorizontal: v2Search.emptyX,
    paddingVertical: v2Search.emptyY,
    borderRadius: v2Radii.cardLg,
    backgroundColor: v2Colors.card,
  },
  badge: {
    width: v2Search.emptyIconCircle,
    height: v2Search.emptyIconCircle,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.limeSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  button: { alignSelf: 'stretch' },
});
