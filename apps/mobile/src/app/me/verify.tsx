import { v2Colors, v2Kept as K, v2Opacity, v2PaymentMethods as P, v2Space } from '@moment/shared';
import { useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { Icon } from '@/components/ui';
import { BackButton, Button, ListCard, PageTitle, Pill, V2Text } from '@/components/v2';
import { submitIdentityVerification } from '@/features/profile/mock';

type Slot = 'cnicFront' | 'cnicBack' | 'selfie';
const SLOTS: { key: Slot; title: string; note: string; selfie?: boolean }[] = [
  { key: 'cnicFront', title: 'CNIC front', note: 'The side with your photo. All four corners in view.' },
  { key: 'cnicBack', title: 'CNIC back', note: 'The side with the address and barcode.' },
  { key: 'selfie', title: 'Selfie', note: 'Your face, well lit, no sunglasses or cap.', selfie: true },
];

/** Verify identity (kept screen, no frame; v2 restyle): CNIC front and back plus a selfie. Submit is a mock. */
export default function VerifyIdentityScreen() {
  const insets = useSafeAreaInsets();
  const client = useQueryClient();
  const [photos, setPhotos] = useState<Partial<Record<Slot, string>>>({});
  const [sending, setSending] = useState(false);
  const ready = SLOTS.every((s) => photos[s.key]);

  const take = (slot: (typeof SLOTS)[number]) => {
    const pick = async (camera: boolean) => {
      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ['images'],
        quality: 0.7,
        cameraType: slot.selfie ? ImagePicker.CameraType.front : ImagePicker.CameraType.back,
      };
      try {
        if (camera) {
          const perm = await ImagePicker.requestCameraPermissionsAsync();
          if (!perm.granted) return showToast('Allow camera access in Settings to take a photo');
        }
        const result = camera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
        const uri = result.canceled ? null : result.assets[0]?.uri;
        if (uri) setPhotos((p) => ({ ...p, [slot.key]: uri }));
      } catch {
        // The Simulator has no camera.
        showToast(camera ? 'No camera available. Choose a photo instead.' : 'Couldn’t open your photos');
      }
    };
    Alert.alert(slot.title, undefined, [
      { text: 'Take photo', onPress: () => void pick(true) },
      { text: 'Choose from photos', onPress: () => void pick(false) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const submit = async () => {
    if (!photos.cnicFront || !photos.cnicBack || !photos.selfie) return;
    setSending(true);
    try {
      await submitIdentityVerification({ cnicFrontUri: photos.cnicFront, cnicBackUri: photos.cnicBack, selfieUri: photos.selfie });
      await client.invalidateQueries({ queryKey: ['identity-verification'] });
      showToast('Thanks! We’ll check your documents within 24 hours.');
      router.back();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Couldn’t send your documents');
      setSending(false);
    }
  };

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: v2Space.stack }}
        showsVerticalScrollIndicator={false}
      >
        <BackButton />
        <PageTitle title="Verify your identity" subtitle="Businesses and groups trust verified guests more. Only the Moment team sees your documents." />
        <View style={styles.content}>
          <ListCard>
            {SLOTS.map((slot, i) => {
              const uri = photos[slot.key];
              return (
                <Pressable
                  key={slot.key}
                  onPress={() => take(slot)}
                  style={({ pressed }) => [styles.slot, pressed && styles.pressed]}
                  accessibilityRole="button"
                  accessibilityLabel={`Step ${i + 1}: ${slot.title}. ${slot.note}${uri ? ' Added. Tap to replace' : ''}`}
                >
                  <View style={[styles.thumb, slot.selfie && styles.thumbRound]}>
                    {uri ? <Image source={uri} style={styles.photo} contentFit="cover" /> : <Icon name="v2-plus" size={K.slotIcon} v2Color="dark" />}
                  </View>
                  <View style={styles.text}>
                    <V2Text variant="body14Bold" color="dark">
                      {`${i + 1}. ${slot.title}`}
                    </V2Text>
                    <V2Text variant="body12Medium" color="muted">
                      {slot.note}
                    </V2Text>
                  </View>
                  {uri ? <Pill label="Added" variant="lime" /> : null}
                </Pressable>
              );
            })}
          </ListCard>
          <View style={styles.note}>
            <Icon name="v2-lock" size={P.lockIcon} v2Color="muted" />
            <V2Text variant="body12Medium" color="muted" style={styles.flex}>
              We store these privately and delete them once you’re verified, except what the law asks us to keep.
            </V2Text>
          </View>
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + v2Space.titleBottom }]}>
        <Button label="Send for review" shape="pill" fullWidth onPress={() => void submit()} loading={sending} disabled={!ready} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  pressed: { opacity: v2Opacity.pressed },
  flex: { flex: 1 },
  content: { gap: v2Space.stack },
  slot: { flexDirection: 'row', alignItems: 'center', gap: v2Space.rowGap, paddingHorizontal: v2Space.rowX, paddingVertical: v2Space.rowY },
  thumb: {
    width: K.slotThumb,
    height: K.slotThumb,
    borderRadius: K.slotThumbRadius,
    backgroundColor: v2Colors.limeSoft,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  thumbRound: { borderRadius: K.slotThumb / 2 },
  photo: { width: K.slotThumb, height: K.slotThumb },
  text: { flex: 1, gap: v2Space.lineGap },
  note: { flexDirection: 'row', alignItems: 'center', gap: P.lockGap, paddingHorizontal: v2Space.rowX },
  footer: { paddingHorizontal: v2Space.screenX, paddingTop: v2Space.stack },
});
