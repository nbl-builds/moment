import { v2Colors, v2Space } from '@moment/shared';
import { useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, PageTitle } from '@/components/v2';

/** Where promo banners and not-yet-built rows (List your business, Phase 11b) lead until their screens exist. */
export default function ComingSoon() {
  const insets = useSafeAreaInsets();
  const { title, note } = useLocalSearchParams<{ title?: string; note?: string }>();
  return (
    <View style={[styles.screen, { paddingTop: insets.top + v2Space.headerTop }]}>
      <BackButton />
      <PageTitle title={title ?? 'Coming soon'} subtitle={note ?? 'This offer opens here soon.'} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: v2Space.screenX, backgroundColor: v2Colors.bg },
});
