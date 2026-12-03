import { formatPrice, v2Colors, v2Home, v2Opacity, v2Radii, v2Space } from '@moment/shared';
import { Pressable, StyleSheet, View } from 'react-native';
import { V2Text } from '@/components/v2';

/** Invite banner (1988:4053): dark card, the reward from config (`referrals.reward_amount`), lime Invite key. */
export function InviteBanner({ reward, onPress }: { reward: number | null; onPress: () => void }) {
  const title = reward ? `Invite friends, get ${formatPrice(reward)}` : 'Invite friends';
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${title}. You both save on your next booking`} style={({ pressed }) => [styles.card, pressed && styles.pressed]}>
      <View style={styles.text}>
        <V2Text variant="body16Bold" color="textOnDark">
          {title}
        </V2Text>
        <V2Text variant="body12Medium" color="mutedOnDark">
          You both save on your next booking
        </V2Text>
      </View>
      <View style={styles.key}>
        <V2Text variant="body14Bold" color="dark">
          Invite
        </V2Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginHorizontal: v2Space.screenX,
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Home.headerToContent,
    padding: v2Home.invitePadding,
    borderRadius: v2Radii.photo,
    backgroundColor: v2Colors.dark,
  },
  pressed: { opacity: v2Opacity.pressed },
  text: { flex: 1, gap: v2Home.textGap },
  key: { paddingHorizontal: v2Home.keyX, paddingVertical: v2Home.keyY, borderRadius: v2Radii.buttonSm, backgroundColor: v2Colors.lime },
});
