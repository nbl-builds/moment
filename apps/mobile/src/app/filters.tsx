import { formatPrice, v2Colors, v2Opacity, v2Radii, v2Search, v2Sizes, v2Space, withAlpha } from '@moment/shared';
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/ui/icon';
import type { IconName } from '@/components/ui/icons';
import { Button, Chip, Pill, Slider, Toggle, V2Text } from '@/components/v2';
import { useMyProfile } from '@/features/auth/use-session';
import { useUserPlace } from '@/features/home/use-user-place';
import { LanguageSheet } from '@/features/search/components/language-sheet';
import { WhenSheet } from '@/features/search/components/when-sheet';
import { WhereSheet } from '@/features/search/components/where-sheet';
import {
  activeFilterCount,
  CATEGORY_CHIPS,
  clearFilters,
  decodeFilters,
  DISTANCE,
  distanceLabel,
  encodeFilters,
  languagesLabel,
  PRICE,
  priceLabel,
  RATINGS,
  ratingLabel,
  whenLabel,
  whereLabel,
  type SearchFilterState,
} from '@/features/search/filters';
import { ensureLocation } from '@/features/search/location';
import { searchCount } from '@/features/search/search';

type Sheet = 'where' | 'when' | 'language' | null;
const COUNT_DEBOUNCE_MS = 300;

/**
 * Filters (2003:3176, full scroll 2003:3298). Opened from Home's filter key,
 * Search and Results (prefilled). "Show N results" counts live and opens Results.
 */
export default function FiltersScreen() {
  const params = useLocalSearchParams<{ filters?: string; from?: string }>();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { place, ready } = useUserPlace();
  const { data: me } = useMyProfile();
  const [f, setF] = useState<SearchFilterState>(() => decodeFilters(params.filters));
  const [sheet, setSheet] = useState<Sheet>(null);
  const [counted, setCounted] = useState(f);

  useEffect(() => {
    const t = setTimeout(() => setCounted(f), COUNT_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [f]);

  const count = useQuery({
    queryKey: ['search-count', encodeFilters(counted), place.coords?.lat, place.coords?.lng],
    queryFn: () => searchCount(counted, place.coords),
    enabled: ready,
    placeholderData: keepPreviousData,
  });

  const update = (patch: Partial<SearchFilterState>) => setF((s) => ({ ...s, ...patch }));
  const toggleCategory = (key: string) =>
    update({ categories: f.categories.includes(key) ? f.categories.filter((k) => k !== key) : [...f.categories, key] });

  const setDistance = async (km: number) => {
    const next = km >= DISTANCE.max ? null : km;
    if (next !== null && !place.coords && !(await ensureLocation(queryClient))) return update({ maxDistanceKm: null });
    update({ maxDistanceKm: next });
  };

  const apply = () => {
    const href = { pathname: '/search-results', params: { filters: encodeFilters(f) } } as const;
    // From Results: back to it with the new filters. From Home or Search: Results in place of Filters.
    if (params.from === 'results') router.dismissTo(href);
    else router.replace(href);
  };

  const dirty = activeFilterCount(f) > 0;
  const n = count.data;
  const showLabel = n === undefined ? 'Show results' : `Show ${n} ${n === 1 ? 'result' : 'results'}`;
  const bottom = Math.max(insets.bottom, v2Space.stack);

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + v2Space.headerTop, paddingBottom: bottom + v2Sizes.button + v2Search.blockGap }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <Pressable
            onPress={() => router.back()}
            accessibilityRole="button"
            accessibilityLabel="Close filters"
            style={({ pressed }) => [styles.close, pressed && styles.pressed]}
          >
            <Icon name="v2-plus" size={v2Search.closeIcon} v2Color="dark" style={styles.cross} />
          </Pressable>
          {/* Reset keeps the search text: it clears the filters only. */}
          <Pressable
            onPress={() => setF(clearFilters(f))}
            disabled={!dirty}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Reset filters"
            accessibilityState={{ disabled: !dirty }}
          >
            <V2Text variant="body14Bold" color={dirty ? 'dark' : 'subtle'}>
              Reset
            </V2Text>
          </Pressable>
        </View>
        <V2Text variant="h2" color="dark" style={styles.title}>
          Filters
        </V2Text>

        <View style={styles.groups}>
          <Group title="Category">
            <View style={styles.chips}>
              {CATEGORY_CHIPS.map((c) => (
                <Chip key={c.key} label={c.label} fill="bg" role="checkbox" selected={f.categories.includes(c.key)} onPress={() => toggleCategory(c.key)} />
              ))}
              {f.subcategory ? (
                <Chip label={f.subcategory.label} fill="bg" role="checkbox" selected onPress={() => update({ subcategory: null })} />
              ) : null}
            </View>
          </Group>

          <View style={[styles.card, styles.rows]}>
            <PickRow icon="v2-pin-outline" label="Where" value={whereLabel(f.where)} onPress={() => setSheet('where')} />
            <PickRow icon="v2-calendar" label="When" value={whenLabel(f.date)} onPress={() => setSheet('when')} />
            <PickRow icon="v2-chat-bubble" label="Language" value={languagesLabel(f.languages)} onPress={() => setSheet('language')} />
          </View>

          <View style={[styles.card, styles.soloRow]}>
            <View style={styles.flex}>
              <V2Text variant="body16Bold" color="dark">
                Solo pros only
              </V2Text>
              <V2Text variant="body12Medium" color="muted">
                Independent tutors, guides and artists
              </V2Text>
            </View>
            <Toggle value={f.soloOnly} onChange={(v) => update({ soloOnly: v })} accessibilityLabel="Solo pros only" />
          </View>

          <Group title="Distance" value={distanceLabel(f.maxDistanceKm)}>
            <Slider
              value={f.maxDistanceKm ?? DISTANCE.max}
              min={DISTANCE.min}
              max={DISTANCE.max}
              step={DISTANCE.step}
              onChange={(km) => void setDistance(km)}
              accessibilityLabel="Distance"
              accessibilityValueText={distanceLabel(f.maxDistanceKm)}
            />
            <Ends from={`${DISTANCE.min} km`} to={`${DISTANCE.max} km+`} />
          </Group>

          <Group title="Price" value={priceLabel(f.maxPrice)}>
            <Slider
              value={f.maxPrice ?? PRICE.max}
              min={PRICE.min}
              max={PRICE.max}
              step={PRICE.step}
              onChange={(v) => update({ maxPrice: v >= PRICE.max ? null : v })}
              accessibilityLabel="Price"
              accessibilityValueText={priceLabel(f.maxPrice)}
            />
            <Ends from={formatPrice(PRICE.min)} to={`${formatPrice(PRICE.max)}+`} />
          </Group>

          <Group title="Rating">
            <View style={styles.ratings}>
              <Chip label="Any" fill="bg" role="checkbox" selected={f.minRating === null} onPress={() => update({ minRating: null })} style={styles.flex} />
              {RATINGS.map((r) => (
                <Chip
                  key={r}
                  label={ratingLabel(r)}
                  fill="bg"
                  role="checkbox"
                  selected={f.minRating === r}
                  onPress={() => update({ minRating: r })}
                  accessibilityLabel={`${ratingLabel(r)} stars`}
                  style={styles.flex}
                />
              ))}
            </View>
          </Group>
        </View>
      </ScrollView>

      <View style={styles.bottom} pointerEvents="box-none">
        <LinearGradient
          pointerEvents="none"
          colors={[withAlpha(v2Colors.bg, 0), v2Colors.bg, v2Colors.bg]}
          locations={[0, 0.4, 1]}
          style={[styles.fade, { height: v2Search.fade + bottom }]}
        />
        <Button label={showLabel} onPress={apply} style={[styles.show, { marginBottom: bottom }]} />
      </View>

      <WhereSheet
        visible={sheet === 'where'}
        value={f.where}
        homeCity={me?.profile.home_city ?? null}
        onDone={(where) => {
          update({ where });
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />
      <WhenSheet
        visible={sheet === 'when'}
        value={f.date}
        onDone={(date) => {
          update({ date });
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />
      <LanguageSheet
        visible={sheet === 'language'}
        value={f.languages}
        onDone={(languages) => {
          update({ languages });
          setSheet(null);
        }}
        onClose={() => setSheet(null)}
      />
    </View>
  );
}

/** White filter card (2003:3328): Bold 16 title, an optional soft lime value pill, content 12 below. */
function Group({ title, value, children }: { title: string; value?: string; children: ReactNode }) {
  return (
    <View style={[styles.card, styles.group]}>
      <View style={styles.groupHeader}>
        <V2Text variant="body16Bold" color="dark">
          {title}
        </V2Text>
        {value ? <Pill label={value} variant="limeSoft" style={styles.pill} /> : null}
      </View>
      {children}
    </View>
  );
}

/** Where / When / Language row (2003:3346): grey icon circle, muted label over a bold value, "›". */
function PickRow({ icon, label, value, onPress }: { icon: IconName; label: string; value: string; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      style={({ pressed }) => [styles.pickRow, pressed && styles.pressed]}
    >
      <View style={styles.iconCircle}>
        <Icon name={icon} size={v2Search.rowIcon} v2Color="dark" />
      </View>
      <View style={styles.flex}>
        <V2Text variant="body12Medium" color="muted">
          {label}
        </V2Text>
        <V2Text variant="body15Bold" color="dark" numberOfLines={1}>
          {value}
        </V2Text>
      </View>
      <V2Text variant="h4" color="muted">
        ›
      </V2Text>
    </Pressable>
  );
}

/** Slider end labels ("1 km" / "20 km+"). */
function Ends({ from, to }: { from: string; to: string }) {
  return (
    <View style={styles.ends}>
      <V2Text variant="body12Medium" color="muted">
        {from}
      </V2Text>
      <V2Text variant="body12Medium" color="muted">
        {to}
      </V2Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  content: { paddingHorizontal: v2Space.screenX },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  close: {
    width: v2Sizes.backButton,
    height: v2Sizes.backButton,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cross: { transform: [{ rotate: '45deg' }] },
  pressed: { opacity: v2Opacity.pressed },
  title: { marginTop: v2Search.titleTop },
  groups: { marginTop: v2Search.titleToGroups, gap: v2Space.stack },
  card: { backgroundColor: v2Colors.card, borderRadius: v2Radii.card },
  group: { padding: v2Space.card, gap: v2Space.stack },
  groupHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  pill: { paddingHorizontal: v2Search.pillX, paddingVertical: v2Search.pillY },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: v2Search.chipGap },
  rows: { paddingHorizontal: v2Space.card, paddingVertical: v2Search.rowsY },
  pickRow: { flexDirection: 'row', alignItems: 'center', gap: v2Space.rowGap, paddingVertical: v2Search.rowY },
  iconCircle: {
    width: v2Search.rowIconCircle,
    height: v2Search.rowIconCircle,
    borderRadius: v2Radii.round,
    backgroundColor: v2Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1 },
  soloRow: { flexDirection: 'row', alignItems: 'center', gap: v2Space.rowGap, padding: v2Space.card },
  ends: { flexDirection: 'row', justifyContent: 'space-between' },
  ratings: { flexDirection: 'row', gap: v2Search.chipGap },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, justifyContent: 'flex-end' },
  fade: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  show: { marginHorizontal: v2Space.screenX },
});
