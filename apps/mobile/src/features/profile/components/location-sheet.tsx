import { LAUNCH_CITIES, nearestLaunchCity, v2Colors, v2Opacity, v2Radii, v2Sizes, v2Space } from '@moment/shared';
import * as Location from 'expo-location';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { showToast } from '@/components/toast';
import { Icon } from '@/components/ui/icon';
import { BottomSheet, RadioRow, TextField, V2Text } from '@/components/v2';

/** Launch cities first, then other Pakistani cities people book from. */
export const PAKISTAN_CITIES = [
  ...LAUNCH_CITIES,
  'Rawalpindi',
  'Faisalabad',
  'Multan',
  'Peshawar',
  'Quetta',
  'Sialkot',
  'Gujranwala',
  'Hyderabad',
  'Abbottabad',
  'Murree',
  'Gilgit',
  'Hunza',
  'Skardu',
  'Swat',
  'Bahawalpur',
  'Sukkur',
] as const;

/** "Islamabad" -> "Islamabad, Pakistan" for display. */
export const cityLabel = (city: string) => `${city}, Pakistan`;

/**
 * Choose an area, in v2 style (built from the v2 sheet, field and radio rows):
 * search Pakistani cities or use the device's location. No maps provider yet,
 * so search filters a fixed city list.
 */
export function LocationSheet({
  visible,
  current,
  onPick,
  onClose,
}: {
  visible: boolean;
  current: string | null;
  onPick: (city: string) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const q = query.trim().toLowerCase();
  const cities = PAKISTAN_CITIES.filter((c) => c.toLowerCase().includes(q));

  const close = () => {
    setQuery('');
    onClose();
  };
  const pick = (city: string) => {
    setQuery('');
    onPick(city);
  };

  const locateMe = async () => {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== Location.PermissionStatus.GRANTED) {
        showToast('Allow location in Settings to use where you are');
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      const launch = nearestLaunchCity(coords);
      if (launch) return pick(launch);
      const [place] = await Location.reverseGeocodeAsync({ latitude: coords.lat, longitude: coords.lng }).catch(() => []);
      const city = place?.city ?? place?.subregion ?? null;
      if (city && place?.isoCountryCode === 'PK') return pick(city);
      showToast('Moment isn’t in your area yet. Pick a city instead.');
    } catch {
      showToast('Couldn’t find where you are. Pick a city instead.');
    } finally {
      setLocating(false);
    }
  };

  return (
    <BottomSheet visible={visible} onRequestClose={close} title="Choose an area" subtitle="We’ll show places and pros near you.">
      <TextField
        value={query}
        onChangeText={setQuery}
        placeholder="Search city"
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel="Search city"
        leading={<Icon name="search-solid" size={v2Sizes.fieldIcon} v2Color="muted" />}
      />
      <Pressable
        onPress={() => void locateMe()}
        disabled={locating}
        style={({ pressed }) => [styles.current, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel="Use current location"
      >
        <View style={styles.pinTile}>
          {locating ? <ActivityIndicator color={v2Colors.dark} /> : <Icon name="v2-pin" size={v2Sizes.fieldIcon} v2Color="dark" />}
        </View>
        <V2Text variant="body15Bold" color="dark">
          Use current location
        </V2Text>
      </Pressable>
      <View style={styles.list}>
        {cities.length === 0 ? (
          <V2Text variant="body14Medium" color="muted">
            No Pakistani city matches “{query.trim()}”.
          </V2Text>
        ) : (
          cities.map((city) => (
            <RadioRow key={city} title={cityLabel(city)} selected={city === current} onPress={() => pick(city)} radioSize="sm" />
          ))
        )}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  current: { flexDirection: 'row', alignItems: 'center', gap: v2Space.rowGap },
  pinTile: {
    width: v2Sizes.buttonCompact,
    height: v2Sizes.buttonCompact,
    borderRadius: v2Radii.row,
    backgroundColor: v2Colors.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: { gap: v2Space.cardGap },
  pressed: { opacity: v2Opacity.pressed },
});
