import { v2Colors, v2Space } from '@moment/shared';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, PageTitle } from '@/components/v2';
import { InvitePanel, useInviteLine } from '@/features/referrals/components/invite-panel';

/** Invite friends (2015:2796): the reward line (amount from config), your link, stats and recent invites. */
export default function InviteScreen() {
  const insets = useSafeAreaInsets();
  const line = useInviteLine();
  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: insets.bottom + v2Space.screenBottom }}
        showsVerticalScrollIndicator={false}
      >
        <BackButton />
        <PageTitle title="Invite friends" subtitle={line} />
        <InvitePanel />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
});
