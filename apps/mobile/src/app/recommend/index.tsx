import { formatPrice, v2Colors, v2Opacity, v2Radii, v2Recommend as R, v2Sizes, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, Button, V2Text } from '@/components/v2';
import { useAppSettings } from '@/features/profile/queries';

const PHOTOS = {
  shop: require('../../../assets/v2/recommend/type-business.jpg'),
  solo_pro: require('../../../assets/v2/people/person-woman-smiling.png'),
};

const TYPES = [
  { value: 'shop', title: 'A business', subtitle: 'Salons, spas, studios, tour companies' },
  { value: 'solo_pro', title: 'A solo pro', subtitle: 'Tutors, guides, makeup artists, trainers' },
] as const;

type RecommendType = (typeof TYPES)[number]['value'];

/** Recommend a place: type (2010:2452). A business or a solo pro, then Details. */
export default function RecommendTypeScreen() {
  const insets = useSafeAreaInsets();
  const reward = useAppSettings().data?.recommendReward;
  const [type, setType] = useState<RecommendType>('shop');

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: v2Space.stack }}
        showsVerticalScrollIndicator={false}
      >
        <BackButton />
        <View style={styles.content}>
          <View style={styles.title}>
            <V2Text variant="h2" color="dark" accessibilityRole="header">
              Recommend a place
            </V2Text>
            <V2Text variant="body14Medium" color="muted">
              Know a great shop or pro that isn’t on Moment yet? Tell us and we’ll invite them.
            </V2Text>
          </View>
          <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
            What is it?
          </V2Text>
          <View style={styles.options} accessibilityRole="radiogroup">
            {TYPES.map((t) => {
              const on = t.value === type;
              return (
                <Pressable
                  key={t.value}
                  onPress={() => setType(t.value)}
                  accessibilityRole="radio"
                  accessibilityLabel={`${t.title}, ${t.subtitle}`}
                  accessibilityState={{ selected: on }}
                  style={({ pressed }) => [styles.option, { backgroundColor: on ? v2Colors.dark : v2Colors.card }, pressed && styles.pressed]}
                >
                  <Image
                    source={PHOTOS[t.value]}
                    style={[styles.photo, { borderRadius: t.value === 'shop' ? R.optionPhotoRadius : v2Radii.round }]}
                    contentFit="cover"
                  />
                  <View style={styles.optionText}>
                    <V2Text variant="body16Bold" color={on ? 'textOnDark' : 'dark'}>
                      {t.title}
                    </V2Text>
                    <V2Text variant="body12Medium" color={on ? 'mutedOnDark' : 'muted'}>
                      {t.subtitle}
                    </V2Text>
                  </View>
                  <View style={[styles.radio, !on && styles.radioOff]}>{on ? <View style={styles.dot} /> : null}</View>
                </Pressable>
              );
            })}
          </View>
          {reward ? (
            <View style={styles.note}>
              <V2Text variant="body14Bold" color="dark">
                {`If they join, you get ${formatPrice(reward)} off your next booking.`}
              </V2Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + v2Space.titleBottom }]}>
        <Button label="Continue" shape="pill" fullWidth onPress={() => router.push({ pathname: '/recommend/details', params: { type } })} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  pressed: { opacity: v2Opacity.pressed },
  content: { gap: R.gap, marginTop: v2Space.titleTop },
  title: { gap: R.titleGap },
  options: { gap: R.gap },
  option: { flexDirection: 'row', alignItems: 'center', gap: R.optionGap, padding: R.optionPadding, borderRadius: R.optionRadius },
  photo: { width: R.optionPhoto, height: R.optionPhoto },
  optionText: { flex: 1, gap: R.optionTextGap },
  radio: { width: v2Sizes.radio, height: v2Sizes.radio, borderRadius: v2Radii.round, alignItems: 'center', justifyContent: 'center' },
  radioOff: { borderWidth: v2Sizes.border, borderColor: v2Colors.subtle },
  dot: { width: v2Sizes.radioDot, height: v2Sizes.radioDot, borderRadius: v2Radii.round, backgroundColor: v2Colors.lime },
  note: { paddingHorizontal: R.noteX, paddingVertical: R.noteY, borderRadius: R.noteRadius, backgroundColor: v2Colors.limeSoft },
  footer: { paddingHorizontal: v2Space.screenX, paddingTop: v2Space.stack },
});
