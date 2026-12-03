import { useState } from 'react';
import { BottomSheet, Button, CheckRow } from '@/components/v2';
import { LANGUAGES } from '../filters';

export interface LanguageSheetProps {
  visible: boolean;
  value: string[];
  onDone: (codes: string[]) => void;
  onClose: () => void;
}

/** Language (2003:3952): pick any number; results show pros who speak any of them. */
export function LanguageSheet({ visible, value, onDone, onClose }: LanguageSheetProps) {
  const [draft, setDraft] = useState<string[]>(value);

  // Start from the applied languages each time the sheet opens.
  const [open, setOpen] = useState(visible);
  if (visible !== open) {
    setOpen(visible);
    if (visible) setDraft(value);
  }

  const toggle = (code: string) => setDraft((d) => (d.includes(code) ? d.filter((c) => c !== code) : [...d, code]));

  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      title="Language"
      subtitle="Pros who speak any of these"
      footer={<Button label="Done" onPress={() => onDone(LANGUAGES.map((l) => l.code).filter((c) => draft.includes(c)))} />}
    >
      {LANGUAGES.map((l) => (
        <CheckRow key={l.code} label={l.label} checked={draft.includes(l.code)} onPress={() => toggle(l.code)} />
      ))}
    </BottomSheet>
  );
}
