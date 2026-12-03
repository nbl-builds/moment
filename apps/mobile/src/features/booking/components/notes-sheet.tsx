import { v2Booking, v2Colors, v2Radii, v2Search, v2Sizes, v2Space } from '@moment/shared';
import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';
import { BottomSheet, Button, TagChip, V2Text, v2TextStyle } from '@/components/v2';

const B = v2Booking;

/** Quick notes (1994:4170): tapping one adds it to the note. */
const QUICK = ['Running late', 'First visit', 'Allergies', 'Quiet room'] as const;

/** Add a note (1994:4162): a 140pt box, quick chips, a 300 character count and Save note. */
export function NotesSheet({ visible, value, onSave, onClose }: { visible: boolean; value: string; onSave: (notes: string) => void; onClose: () => void }) {
  const [text, setText] = useState(value);
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setText(value);
  }

  const add = (chip: string) => {
    const next = text.trim() ? `${text.trim().replace(/[.,]?$/, '.')} ${chip}.` : `${chip}.`;
    setText(next.slice(0, B.notesMax));
  };

  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      title="Add a note"
      subtitle="Anything the provider should know?"
      footer={<Button label="Save note" onPress={() => onSave(text.trim())} />}
    >
      <View style={styles.box}>
        <TextInput
          value={text}
          onChangeText={setText}
          multiline
          maxLength={B.notesMax}
          placeholder="Type your note"
          placeholderTextColor={v2Colors.subtle}
          textAlignVertical="top"
          style={styles.input}
          accessibilityLabel="Note for the provider"
        />
      </View>
      <View style={styles.chips}>
        {QUICK.map((q) => (
          <TagChip key={q} label={`+ ${q}`} selected={false} fill="bg" onPress={() => add(q)} />
        ))}
      </View>
      <V2Text variant="body12Medium" color="muted" accessibilityLabel={`${text.length} of ${B.notesMax} characters`}>
        {`${text.length} / ${B.notesMax}`}
      </V2Text>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  box: {
    height: B.notesHeight,
    padding: v2Space.card,
    borderRadius: v2Radii.row,
    borderWidth: v2Sizes.border,
    borderColor: v2Colors.dark,
    backgroundColor: v2Colors.bg,
  },
  input: { ...v2TextStyle('body14SemiBold'), flex: 1, color: v2Colors.dark, padding: 0 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: v2Search.chipGap },
});
