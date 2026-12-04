import {
  LIMITS,
  v2Bookings,
  v2Colors,
  v2Opacity,
  v2Radii,
  v2Sizes,
  v2Space,
} from "@moment/shared";
import {
  getRecordingPermissionsAsync,
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from "expo-audio";
import { useEffect, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, TextInput, View } from "react-native";
import { Icon } from "@/components/ui/icon";
import { V2Text, v2TextStyle } from "@/components/v2";

const C = v2Bookings;

interface ComposerProps {
  onSend: (text: string) => void;
  /** Without onPickPhoto and onVoiceNote there is no "+" (Moment support chat). */
  onPickPhoto?: () => void;
  onVoiceNote?: (note: { uri: string; durationMs: number }) => void;
  /** Called while typing (throttled by the caller). */
  onTyping?: () => void;
  disabled?: boolean;
  /** "Message Vertex Med Spa". */
  placeholder?: string;
  /** Group chat: "Start a vote" in the "+" menu. */
  onStartPoll?: () => void;
}

/**
 * Chat composer (1996:3693): a round white "+", the white field and the lime
 * send key, 48pt each, 10 apart. "+" opens photo and voice note above it.
 */
export function Composer({
  onSend,
  onPickPhoto,
  onVoiceNote,
  onTyping,
  disabled,
  placeholder = "Type a message",
  onStartPoll,
}: ComposerProps) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [recordingSince, setRecordingSince] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearInterval(timer.current);
    },
    [],
  );

  const send = () => {
    const body = text.trim();
    if (!body || disabled) return;
    onSend(body);
    setText("");
  };

  const startRecording = async () => {
    setOpen(false);
    const permission = await microphonePermission();
    if (!permission?.granted) {
      Alert.alert(
        "Microphone is off",
        permission
          ? "Allow microphone access in Settings to send voice notes."
          : "Couldn’t reach the microphone. Try again in a moment.",
      );
      return;
    }
    try {
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      await recorder.prepareToRecordAsync();
      recorder.record();
      const start = Date.now();
      setRecordingSince(start);
      setElapsed(0);
      timer.current = setInterval(() => setElapsed(Date.now() - start), 250);
    } catch (e) {
      Alert.alert(
        "Couldn’t start recording",
        e instanceof Error ? e.message : "Please try again.",
      );
    }
  };

  const stopRecording = async (keep: boolean) => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    const durationMs = recordingSince ? Date.now() - recordingSince : 0;
    setRecordingSince(null);
    try {
      await recorder.stop();
      await setAudioModeAsync({
        allowsRecording: false,
        playsInSilentMode: true,
      });
    } catch {
      // Already stopped.
    }
    if (keep && recorder.uri && durationMs > 500)
      onVoiceNote?.({ uri: recorder.uri, durationMs });
  };

  const recording = recordingSince !== null;
  const seconds = Math.floor(elapsed / 1000);
  const canSend = Boolean(text.trim()) && !disabled;
  const attachments = Boolean(onPickPhoto || onVoiceNote || onStartPoll);

  return (
    <View style={styles.wrap}>
      {open && (
        <View style={styles.options}>
          {onPickPhoto ? (
            <Option
              icon="add-file"
              label="Send a photo"
              onPress={() => (setOpen(false), onPickPhoto())}
            />
          ) : null}
          {onVoiceNote ? (
            <Option
              icon="mic"
              label="Record a voice note"
              onPress={() => void startRecording()}
            />
          ) : null}
          {onStartPoll ? (
            <Option
              icon="v2-idea"
              label="Start a vote"
              onPress={() => (setOpen(false), onStartPoll())}
            />
          ) : null}
        </View>
      )}
      <View style={styles.row}>
        {recording ? (
          <>
            <Pressable
              onPress={() => void stopRecording(false)}
              style={styles.round}
              accessibilityRole="button"
              accessibilityLabel="Discard voice note"
            >
              <Icon name="trash" size={v2Sizes.fieldIcon} v2Color="muted" />
            </Pressable>
            <View
              style={[styles.field, styles.recording]}
              accessibilityLiveRegion="polite"
            >
              <View style={styles.recDot} />
              <V2Text variant="body14Medium" color="dark">
                Recording {Math.floor(seconds / 60)}:
                {String(seconds % 60).padStart(2, "0")}
              </V2Text>
            </View>
            <Pressable
              onPress={() => void stopRecording(true)}
              style={[styles.round, styles.send]}
              accessibilityRole="button"
              accessibilityLabel="Send voice note"
            >
              <Icon name="v2-send" size={C.cartIcon} v2Color="dark" />
            </Pressable>
          </>
        ) : (
          <>
            {attachments ? (
              <Pressable
                onPress={() => setOpen((v) => !v)}
                style={({ pressed }) => [
                  styles.round,
                  open && styles.plusOpen,
                  pressed && styles.pressed,
                ]}
                accessibilityRole="button"
                accessibilityLabel="Attachments"
                accessibilityState={{ expanded: open }}
              >
                <Icon name="v2-plus" size={C.cartIcon} v2Color="dark" />
              </Pressable>
            ) : null}
            <View style={styles.field}>
              <TextInput
                value={text}
                onChangeText={(t) => {
                  setText(t);
                  if (t) onTyping?.();
                }}
                placeholder={placeholder}
                placeholderTextColor={v2Colors.muted}
                style={styles.input}
                multiline
                maxLength={LIMITS.messageBody}
                accessibilityLabel="Message"
                onFocus={() => setOpen(false)}
              />
            </View>
            <Pressable
              onPress={send}
              disabled={!canSend}
              style={({ pressed }) => [
                styles.round,
                styles.send,
                !canSend && styles.disabled,
                pressed && styles.pressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel="Send"
              accessibilityState={{ disabled: !canSend }}
            >
              <Icon name="v2-send" size={C.cartIcon} v2Color="dark" />
            </Pressable>
          </>
        )}
      </View>
    </View>
  );
}

/** Current microphone permission, asking only if needed. Gives up after 8 s (a stuck prompt). */
async function microphonePermission() {
  const ask = async () => {
    const current = await getRecordingPermissionsAsync();
    if (current.granted || !current.canAskAgain) return current;
    return requestRecordingPermissionsAsync();
  };
  return Promise.race([
    ask().catch(() => null),
    new Promise<null>((resolve) => setTimeout(() => resolve(null), 8000)),
  ]);
}

function Option({
  icon,
  label,
  onPress,
}: {
  icon: "add-file" | "mic" | "v2-idea";
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.round, pressed && styles.pressed]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Icon name={icon} size={v2Sizes.fieldIcon} v2Color="dark" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: C.composerGap },
  options: { gap: C.composerGap },
  row: { flexDirection: "row", alignItems: "flex-end", gap: C.composerGap },
  round: {
    width: C.composer,
    height: C.composer,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  plusOpen: { backgroundColor: v2Colors.mutedOnDark },
  send: { backgroundColor: v2Colors.lime },
  disabled: { opacity: v2Opacity.disabled },
  pressed: { opacity: v2Opacity.pressed },
  field: {
    flex: 1,
    minHeight: C.composer,
    borderRadius: C.composer / 2,
    backgroundColor: v2Colors.card,
    paddingHorizontal: v2Space.fieldX,
    justifyContent: "center",
  },
  input: {
    ...v2TextStyle("body14Medium"),
    color: v2Colors.dark,
    maxHeight: C.composerMaxHeight,
    paddingTop: v2Space.cardGap,
    paddingBottom: v2Space.cardGap,
  },
  recording: {
    flexDirection: "row",
    alignItems: "center",
    gap: v2Space.cardGap,
  },
  recDot: {
    width: v2Sizes.unreadDot,
    height: v2Sizes.unreadDot,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.orange,
  },
});
