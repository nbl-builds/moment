import { v2Bookings, v2Colors, v2Radii } from '@moment/shared';
import { Image, type ImageSource } from 'expo-image';
import { StyleSheet, View } from 'react-native';

const A = v2Bookings;

const BOOKINGS_PHOTOS = [
  require('../../../../assets/images/bookings/empty-1.jpg'),
  require('../../../../assets/images/bookings/empty-2.jpg'),
  require('../../../../assets/images/bookings/empty-3.jpg'),
] as const;

/**
 * Bookings empty art (1995:3348): three photos with white borders, the outer
 * two turned 6 degrees. Groups New user (1979:4316) uses the same collage with
 * its own `photos` (left, centre, right).
 */
export function BookingsEmptyArt({ photos = BOOKINGS_PHOTOS }: { photos?: readonly [ImageSource | number, ImageSource | number, ImageSource | number] }) {
  return (
    <View style={styles.art} accessible={false}>
      <View style={[styles.side, styles.left]}>
        <Image source={photos[0]} style={styles.fill} contentFit="cover" />
      </View>
      <View style={[styles.side, styles.right]}>
        <Image source={photos[2]} style={styles.fill} contentFit="cover" />
      </View>
      <View style={styles.center}>
        <Image source={photos[1]} style={styles.fill} contentFit="cover" />
      </View>
    </View>
  );
}

const frame = { position: 'absolute', borderWidth: A.artBorder, borderColor: v2Colors.card, borderRadius: v2Radii.cardLg, overflow: 'hidden', backgroundColor: v2Colors.bg } as const;

const styles = StyleSheet.create({
  art: { width: A.artWidth, height: A.artHeight },
  fill: { flex: 1 },
  side: { ...frame, width: A.artPhoto, height: A.artPhoto },
  left: { left: A.artLeftLeft, top: A.artLeftTop, transform: [{ rotate: `-${A.artTilt}deg` }] },
  right: { left: A.artRightLeft, top: A.artRightTop, transform: [{ rotate: `${A.artTilt}deg` }] },
  center: { ...frame, width: A.artCenter, height: A.artCenter, left: A.artCenterLeft, top: 0 },
});
