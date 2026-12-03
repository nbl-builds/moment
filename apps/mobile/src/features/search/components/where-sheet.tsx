import { v2Colors, v2Opacity, v2Radii, v2Search, v2Sizes, v2Space } from '@moment/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Icon } from '@/components/ui/icon';
import { BottomSheet, Button, SearchField, V2Text } from '@/components/v2';
import { api } from '@/lib/api';
import type { SearchWhere } from '../filters';
import { ensureLocation } from '../location';

/** Areas shown before typing (Figma shows three besides the saved one). */
const SUGGESTED = 3;
const MATCHES = 8;

type Option = { key: string; title: string; subtitle?: string; where: SearchWhere };

const keyOf = (w: SearchWhere | null) => (!w ? '' : w.kind === 'near' ? 'near' : `${w.city}|${w.area ?? ''}`);

export interface WhereSheetProps {
  visible: boolean;
  value: SearchWhere | null;
  /** The profile's home city ("Saved · Home"). */
  homeCity: string | null;
  onDone: (where: SearchWhere | null) => void;
  onClose: () => void;
}

/**
 * Where (2003:3432): search an area or city, use the current location, or
 * pick a saved or suggested area. One choice; tap it again to search
 * anywhere. Done applies it. Areas are the ones providers are in.
 */
export function WhereSheet({ visible, value, homeCity, onDone, onClose }: WhereSheetProps) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState<SearchWhere | null>(value);
  const [query, setQuery] = useState('');
  const [locating, setLocating] = useState(false);
  const areas = useQuery({ queryKey: ['search-areas'], queryFn: () => api.catalog.listAreas(), enabled: visible, staleTime: 30 * 60 * 1000 });

  // Start from the applied choice each time the sheet opens (state update during render, not in an effect).
  const [open, setOpen] = useState(visible);
  if (visible !== open) {
    setOpen(visible);
    if (visible) {
      setDraft(value);
      setQuery('');
    }
  }

  const all: Option[] = [];
  if (homeCity) all.push({ key: `${homeCity}|`, title: homeCity, subtitle: 'Saved · Home', where: { kind: 'place', city: homeCity, area: null } });
  const cities = [...new Set((areas.data ?? []).map((a) => a.city))];
  const cityOptions: Option[] = cities
    .filter((c) => c !== homeCity)
    .map((city) => ({ key: `${city}|`, title: city, where: { kind: 'place', city, area: null } }));
  const areaOptions: Option[] = (areas.data ?? []).map((a) => ({
    key: `${a.city}|${a.area}`,
    title: `${a.area}, ${a.city}`,
    where: { kind: 'place', city: a.city, area: a.area },
  }));

  const q = query.trim().toLowerCase();
  let options: Option[];
  if (q) {
    options = [...all, ...cityOptions, ...areaOptions].filter((o) => o.title.toLowerCase().includes(q)).slice(0, MATCHES);
  } else {
    // Saved home, the current choice, then one area from each city.
    const chosen = draft?.kind === 'place' ? [...cityOptions, ...areaOptions].find((o) => o.key === keyOf(draft)) : undefined;
    const onePerCity = cities.flatMap((c) => areaOptions.find((o) => o.where.kind === 'place' && o.where.city === c) ?? []);
    const head = [...all, ...(chosen ? [chosen] : [])];
    const rest = onePerCity.filter((o) => !head.some((h) => h.key === o.key)).slice(0, SUGGESTED);
    options = [...head.filter((o, i) => head.findIndex((h) => h.key === o.key) === i), ...rest];
  }

  const toggle = (w: SearchWhere) => setDraft((d) => (keyOf(d) === keyOf(w) ? null : w));

  const pickCurrentLocation = async () => {
    if (draft?.kind === 'near') return setDraft(null);
    setLocating(true);
    const coords = await ensureLocation(queryClient);
    setLocating(false);
    if (coords) setDraft({ kind: 'near' });
  };

  const near = draft?.kind === 'near';

  return (
    <BottomSheet
      visible={visible}
      onRequestClose={onClose}
      title="Where"
      subtitle="Search an area or use where you are"
      footer={<Button label="Done" onPress={() => onDone(draft)} />}
    >
      <SearchField
        variant="sheet"
        value={query}
        onChangeText={setQuery}
        onClear={() => setQuery('')}
        placeholder="Search area or city"
        autoCorrect={false}
        returnKeyType="search"
        accessibilityLabel="Search area or city"
      />
      <Pressable
        onPress={() => void pickCurrentLocation()}
        disabled={locating}
        accessibilityRole="radio"
        accessibilityState={{ selected: near }}
        accessibilityLabel="Use my current location"
        style={({ pressed }) => [styles.option, { backgroundColor: near ? v2Colors.dark : v2Colors.limeSoft }, pressed && styles.pressed]}
      >
        {locating ? (
          <ActivityIndicator color={v2Colors.dark} />
        ) : (
          <Icon name="v2-pin-outline" size={v2Sizes.fieldIcon} v2Color={near ? 'lime' : 'dark'} />
        )}
        <V2Text variant="body15Bold" color={near ? 'textOnDark' : 'dark'} style={styles.flex}>
          Use my current location
        </V2Text>
        {near ? <RadioDot selected /> : null}
      </Pressable>
      {areas.isError ? (
        <V2Text variant="body14Medium" color="muted">
          Couldn’t load areas. Search or use your location.
        </V2Text>
      ) : q && options.length === 0 && !areas.isPending ? (
        <V2Text variant="body14Medium" color="muted">
          No area matches “{query.trim()}” yet.
        </V2Text>
      ) : null}
      {options.map((o) => {
        const on = keyOf(draft) === o.key;
        return (
          <Pressable
            key={o.key}
            onPress={() => toggle(o.where)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            accessibilityLabel={o.subtitle ? `${o.title}, ${o.subtitle}` : o.title}
            style={({ pressed }) => [styles.option, { backgroundColor: on ? v2Colors.dark : v2Colors.bg }, pressed && styles.pressed]}
          >
            <View style={styles.text}>
              <V2Text variant="body15Bold" color={on ? 'textOnDark' : 'dark'} numberOfLines={1}>
                {o.title}
              </V2Text>
              {o.subtitle ? (
                <V2Text variant="body12Medium" color={on ? 'mutedOnDark' : 'muted'}>
                  {o.subtitle}
                </V2Text>
              ) : null}
            </View>
            <RadioDot selected={on} />
          </Pressable>
        );
      })}
    </BottomSheet>
  );
}

/** Where radio (2003:3572): a lime dot on the dark row when chosen, a grey ring otherwise. */
function RadioDot({ selected }: { selected: boolean }) {
  return <View style={[styles.radio, selected ? styles.radioOn : styles.radioOff]}>{selected ? <View style={styles.dot} /> : null}</View>;
}

const styles = StyleSheet.create({
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.rowGap,
    paddingHorizontal: v2Space.bannerX,
    paddingVertical: v2Space.bannerY,
    borderRadius: v2Search.optionRadius,
  },
  pressed: { opacity: v2Opacity.pressed },
  flex: { flex: 1 },
  text: { flex: 1, gap: v2Space.lineGap },
  radio: {
    width: v2Search.radio,
    height: v2Search.radio,
    borderRadius: v2Radii.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { backgroundColor: v2Colors.dark },
  radioOff: { borderWidth: v2Sizes.border, borderColor: v2Colors.checkBorder },
  dot: { width: v2Search.radioDot, height: v2Search.radioDot, borderRadius: v2Radii.round, backgroundColor: v2Colors.lime },
});
