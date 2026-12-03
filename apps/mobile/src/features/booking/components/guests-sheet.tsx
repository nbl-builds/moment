import { useState } from 'react';
import { BottomSheet, Button, StepperRow, V2Text } from '@/components/v2';
import { guestCount, type DraftGuests } from '../draft';

/** Infants don't count towards max guests; a sensible cap. */
const MAX_INFANTS = 5;

interface GuestsSheetProps {
  visible: boolean;
  value: DraftGuests;
  maxGuests: number;
  minGuests: number;
  onSave: (guests: DraftGuests) => void;
  onClose: () => void;
}

/** Who's coming? (1994:3987): adults, children and infants steppers, then "Save · 4 guests". Pets are dropped in v2. */
export function GuestsSheet({ visible, value, maxGuests, minGuests, onSave, onClose }: GuestsSheetProps) {
  const [edited, setEdited] = useState<DraftGuests | null>(null);
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) setEdited(null);
  }
  const guests = edited ?? value;
  const total = guestCount(guests);
  const room = maxGuests - total;
  const set = (key: keyof DraftGuests) => (n: number) => setEdited({ ...guests, [key]: n });

  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      title="Who’s coming?"
      subtitle="Including you"
      footer={
        <Button
          label={`Save · ${total} guest${total === 1 ? '' : 's'}`}
          disabled={total < minGuests}
          onPress={() => onSave({ ...guests, pets: 0 })}
        />
      }
    >
      <StepperRow label="Adults" note="13 and over" value={guests.adults} min={1} max={guests.adults + Math.max(0, room)} onChange={set('adults')} />
      <StepperRow label="Children" note="2 to 12" value={guests.children} min={0} max={guests.children + Math.max(0, room)} onChange={set('children')} />
      <StepperRow label="Infants" note="Under 2" value={guests.infants} min={0} max={MAX_INFANTS} onChange={set('infants')} />
      <V2Text variant="body12Medium" color="muted">
        {`Up to ${maxGuests} guest${maxGuests === 1 ? '' : 's'}, not counting infants.${minGuests > 1 ? ` Book at least ${minGuests}.` : ''}`}
      </V2Text>
    </BottomSheet>
  );
}

