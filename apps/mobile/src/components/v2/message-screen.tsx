import { v2Colors, v2Space } from '@moment/shared';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton } from './back-button';
import { EmptyState, type EmptyStateProps } from './empty-state';

/**
 * A whole screen for one message: back button and an empty state card on the
 * v2 grey (not found, sign in to chat, nothing to confirm, couldn't load).
 */
export function MessageScreen(props: Omit<EmptyStateProps, 'style'>) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.screen, { paddingTop: insets.top + v2Space.headerTop }]}>
      <BackButton />
      <EmptyState {...props} style={styles.card} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: v2Space.screenX, backgroundColor: v2Colors.bg },
  card: { marginTop: v2Space.titleTop },
});
