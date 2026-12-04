import { v2Colors, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import { Image, type ImageSource } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { V2Text } from './text';

export interface AvatarPerson {
  id: string;
  name: string;
  photo?: ImageSource | number | null;
}

/** xs: Discover rows (20, overlap 6). sm: group list rows (22, overlap 7). md: hero and covers (28, overlap 8). lg: sheet rows (30, overlap 9). xl: Join from invite (44, overlap 13). */
export type AvatarStackSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface AvatarStackProps {
  people: AvatarPerson[];
  /** Faces shown before the "+N" bubble. */
  max?: number;
  size?: AvatarStackSize;
  /** Colour of the surface behind, used for the 2pt ring between faces. */
  on?: 'card' | 'dark' | 'bg';
  /** Caption after the stack ("5 going"): SemiBold 12. */
  caption?: string;
  style?: StyleProp<ViewStyle>;
}

const SIZE: Record<AvatarStackSize, { d: number; overlap: number }> = {
  xs: { d: v2Sizes.avatarXs, overlap: v2Sizes.avatarOverlapXs },
  sm: { d: v2Sizes.avatarSm, overlap: v2Sizes.avatarOverlapSm },
  md: { d: v2Sizes.avatar, overlap: v2Sizes.avatarOverlap },
  lg: { d: v2Sizes.avatarLg, overlap: v2Sizes.avatarOverlapLg },
  xl: { d: v2Sizes.avatarXl, overlap: v2Sizes.avatarOverlapXl },
};

/**
 * v2 overlapping faces (Groups 1969:3890 / 1969:3912, For you 1972:3915): the
 * first face is on top, each with a 2pt ring in the surface colour, then a lime
 * "+N" bubble and an optional caption, 8pt apart.
 */
export function AvatarStack({ people, max = 4, size = 'md', on = 'card', caption, style }: AvatarStackProps) {
  const { d, overlap } = SIZE[size];
  const ring = v2Sizes.avatarBorder;
  const outer = d + ring * 2;
  const shown = people.slice(0, max);
  const more = people.length - shown.length;
  const onDark = on === 'dark';

  return (
    <View style={[styles.row, style]} accessible accessibilityLabel={people.map((p) => p.name).join(', ')}>
      <View style={styles.faces}>
        {shown.map((p, i) => (
          <View
            key={p.id}
            style={[
              styles.face,
              {
                width: outer,
                height: outer,
                borderWidth: ring,
                borderColor: v2Colors[on],
                marginLeft: i === 0 ? 0 : -overlap - ring * 2,
                zIndex: shown.length - i,
              },
            ]}
          >
            {p.photo ? (
              <Image source={p.photo} style={styles.photo} contentFit="cover" />
            ) : (
              <V2Text variant="body12Bold" color="dark">
                {p.name.charAt(0)}
              </V2Text>
            )}
          </View>
        ))}
      </View>
      {more > 0 ? (
        <View style={[styles.more, { height: d, minWidth: d, borderRadius: d / 2 }]}>
          <V2Text variant="body10Bold" color="dark">
            +{more}
          </V2Text>
        </View>
      ) : null}
      {caption ? (
        <V2Text variant="body12SemiBold" color={onDark ? 'mutedOnDark' : 'muted'} numberOfLines={1}>
          {caption}
        </V2Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.avatarPlusGap,
  },
  faces: { flexDirection: 'row' },
  face: {
    borderRadius: v2Radii.round,
    overflow: 'hidden',
    backgroundColor: v2Colors.limeSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: { width: '100%', height: '100%' },
  more: {
    backgroundColor: v2Colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: v2Space.plusX,
  },
});
