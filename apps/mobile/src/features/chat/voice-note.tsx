import { v2Colors, v2VoiceNote as V } from '@moment/shared';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui';
import { V2Text } from '@/components/v2';

const fmt = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** A recorded voice note, played from the device (uploading is mocked). */
export function VoiceNote({ uri, durationMs, mine }: { uri: string; durationMs: number; mine: boolean }) {
  const player = useAudioPlayer(uri);
  const status = useAudioPlayerStatus(player);
  const playing = status.playing;
  const progress = status.duration > 0 ? status.currentTime / status.duration : 0;

  const toggle = () => {
    if (playing) {
      player.pause();
      return;
    }
    if (status.duration > 0 && status.currentTime >= status.duration - 0.05) void player.seekTo(0);
    player.play();
  };

  return (
    <View style={[styles.note, mine ? styles.mine : styles.theirs]}>
      <Pressable
        onPress={toggle}
        hitSlop={8}
        style={[styles.play, mine ? styles.playMine : styles.playTheirs]}
        accessibilityRole="button"
        accessibilityLabel={playing ? 'Pause voice note' : `Play voice note, ${fmt(durationMs)}`}
      >
        {playing ? (
          <View style={styles.pause}>
            <View style={[styles.pauseBar, mine && styles.barMine]} />
            <View style={[styles.pauseBar, mine && styles.barMine]} />
          </View>
        ) : (
          <View style={[styles.triangle, mine && styles.triangleMine]} />
        )}
      </Pressable>
      <View style={styles.track}>
        <View style={[styles.fill, mine && styles.fillMine, { width: `${Math.min(100, progress * 100)}%` }]} />
      </View>
      <V2Text variant="body12Medium" color={mine ? 'textOnDark' : 'muted'}>
        {fmt(playing || status.currentTime > 0 ? status.currentTime * 1000 : durationMs)}
      </V2Text>
      <Icon name="mic" size={V.mic} v2Color={mine ? 'textOnDark' : 'muted'} />
    </View>
  );
}

const styles = StyleSheet.create({
  note: {
    width: V.width,
    height: V.height,
    borderRadius: V.radius,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: V.paddingX,
    gap: V.gap,
  },
  mine: { backgroundColor: v2Colors.dark, borderBottomRightRadius: V.tailMine },
  theirs: { backgroundColor: v2Colors.card, borderTopLeftRadius: V.tailTheirs },
  play: { width: V.play, height: V.play, borderRadius: V.play / 2, alignItems: 'center', justifyContent: 'center' },
  playMine: { backgroundColor: v2Colors.lime },
  playTheirs: { backgroundColor: v2Colors.dark },
  triangle: {
    marginLeft: V.triangleNudge,
    width: 0,
    height: 0,
    borderTopWidth: V.triangleHalf,
    borderBottomWidth: V.triangleHalf,
    borderLeftWidth: V.triangleWidth,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: v2Colors.card,
  },
  triangleMine: { borderLeftColor: v2Colors.dark },
  pause: { flexDirection: 'row', gap: V.pauseGap },
  pauseBar: { width: V.pauseBarWidth, height: V.pauseBarHeight, borderRadius: V.pauseRadius, backgroundColor: v2Colors.card },
  barMine: { backgroundColor: v2Colors.dark },
  track: { flex: 1, height: V.track, borderRadius: V.track / 2, backgroundColor: v2Colors.subtle, overflow: 'hidden' },
  fill: { height: V.track, backgroundColor: v2Colors.dark },
  fillMine: { backgroundColor: v2Colors.lime },
});
