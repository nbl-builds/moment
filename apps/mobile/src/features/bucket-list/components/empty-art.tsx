import { v2BucketList, v2Colors, v2Radii, v2Space } from '@moment/shared';
import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui';

const B = v2BucketList;

const PHOTOS = [
  require('../../../../assets/images/bucket-list/empty-1.jpg'),
  require('../../../../assets/images/bucket-list/empty-2.jpg'),
  require('../../../../assets/images/bucket-list/empty-3.jpg'),
];
const TILT = [`${B.artTilt}deg`, '0deg', `-${B.artTilt}deg`];
/** Room the turned photos take above and below their 104pt box (Figma sizes the row to the turned bounds). */
const TURN = (B.artTilt * Math.PI) / 180;
const TURN_SPACE = (B.artWidth * Math.sin(TURN) + B.artHeight * Math.cos(TURN) - B.artHeight) / 2;

/**
 * Bucket List empty art (1999:3240): three 84 x 104 photos with white borders,
 * overlapping, the outer two turned 8 degrees; a lime circle with a heart under them.
 */
export function BucketEmptyArt() {
  return (
    <View style={styles.wrap} accessible={false}>
      <View style={styles.photos}>
        {PHOTOS.map((source, i) => (
          <View key={i} style={[styles.photo, i > 0 && styles.overlap, i === 1 && styles.front, { transform: [{ rotate: TILT[i] ?? '0deg' }] }]}>
            <Image source={source} style={StyleSheet.absoluteFill} contentFit="cover" />
          </View>
        ))}
      </View>
      <View style={styles.heart}>
        <Icon name="v2-heart" size={B.emptyHeartIcon} v2Color="dark" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: v2Space.emptyGap },
  photos: { flexDirection: 'row', paddingVertical: TURN_SPACE },
  photo: {
    width: B.artWidth,
    height: B.artHeight,
    borderRadius: B.artRadius,
    borderWidth: B.artBorder,
    borderColor: v2Colors.card,
    overflow: 'hidden',
    backgroundColor: v2Colors.bg,
  },
  overlap: { marginLeft: -B.artOverlap },
  front: { zIndex: 1 },
  heart: {
    width: B.emptyHeart,
    height: B.emptyHeart,
    borderRadius: v2Radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.lime,
  },
});
