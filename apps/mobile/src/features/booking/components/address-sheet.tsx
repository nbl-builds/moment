import { visitAddressSchema, VISIT_ADDRESS_MAX, VISIT_AREA_MAX, v2Search, v2Space } from '@moment/shared';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BottomSheet, Button, TagChip, TextField, V2Text } from '@/components/v2';
import type { DraftAddress } from '../draft';

interface AddressSheetProps {
  visible: boolean;
  /** The pro's name ("Where should Ayesha come?"). */
  name: string;
  /** Named areas the pro comes to; empty when they work by distance. */
  areas: string[];
  /** "within 8 km of G-11" for pros who work by distance. */
  radiusText: string | null;
  value: DraftAddress | null;
  onSave: (address: DraftAddress) => void;
  onClose: () => void;
}

/**
 * Home visits: where the pro should come (no Figma frame; built from the v2
 * sheet, chips and text fields). Pros with named areas: pick one. Pros who
 * work by distance: type the area; the server can't check the distance yet
 * (no maps), so the sheet says how far they travel.
 */
export function AddressSheet({ visible, name, areas, radiusText, value, onSave, onClose }: AddressSheetProps) {
  const [area, setArea] = useState(value?.area ?? '');
  const [address, setAddress] = useState(value?.address ?? '');
  const [error, setError] = useState<{ area?: string; address?: string }>({});
  const [wasVisible, setWasVisible] = useState(visible);
  if (visible !== wasVisible) {
    setWasVisible(visible);
    if (visible) {
      setArea(value?.area ?? '');
      setAddress(value?.address ?? '');
      setError({});
    }
  }

  const save = () => {
    const parsed = visitAddressSchema.safeParse({ area, address });
    if (!parsed.success) {
      const issues = parsed.error.issues;
      setError({
        area: issues.find((i) => i.path[0] === 'area')?.message,
        address: issues.find((i) => i.path[0] === 'address')?.message,
      });
      return;
    }
    onSave(parsed.data);
  };

  const first = name.split(' ')[0] ?? name;
  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      title={`Where should ${first} come?`}
      subtitle={areas.length ? `${first} comes to these areas.` : radiusText ? `${first} comes to you ${radiusText}.` : `${first} comes to you.`}
      footer={<Button label="Save address" onPress={save} />}
    >
      {areas.length ? (
        <View style={styles.block}>
          <V2Text variant="body14Bold" color="dark">
            Area
          </V2Text>
          <View style={styles.chips}>
            {areas.map((a) => (
              <TagChip
                key={a}
                label={a}
                tone="dark"
                fill="bg"
                accessibilityRole="checkbox"
                selected={a.toLowerCase() === area.trim().toLowerCase()}
                onPress={() => {
                  setArea(a);
                  setError((e) => ({ ...e, area: undefined }));
                }}
              />
            ))}
          </View>
          {error.area ? (
            <V2Text variant="body12Medium" color="orangeText">
              {error.area}
            </V2Text>
          ) : null}
        </View>
      ) : (
        <TextField
          label="Area"
          value={area}
          onChangeText={(t) => {
            setArea(t);
            setError((e) => ({ ...e, area: undefined }));
          }}
          placeholder="e.g. F-10, Islamabad"
          maxLength={VISIT_AREA_MAX}
          error={error.area}
          helperText={radiusText ? `Must be ${radiusText}.` : undefined}
          autoCapitalize="words"
        />
      )}
      <TextField
        label="Address"
        value={address}
        onChangeText={(t) => {
          setAddress(t);
          setError((e) => ({ ...e, address: undefined }));
        }}
        placeholder="House 12, Street 4, near the park"
        maxLength={VISIT_ADDRESS_MAX}
        error={error.address}
        helperText="House, street and anything that helps them find you."
        autoCapitalize="sentences"
        autoComplete="street-address"
        textContentType="fullStreetAddress"
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  block: { gap: v2Space.fieldLabel },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: v2Search.chipGap },
});
