import { v2Colors, v2Search, v2Space } from '@moment/shared';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, Chip, SearchField, V2Text } from '@/components/v2';
import { useUserPlace } from '@/features/home/use-user-place';
import { SuggestionsCard } from '@/features/search/components/suggestions-card';
import { CATEGORY_CHIPS, decodeFilters, EMPTY_FILTERS, encodeFilters, type SearchFilterState } from '@/features/search/filters';
import { openResult } from '@/features/search/labels';
import { addRecentSearch, clearRecentSearches, getRecentSearches, RECENT_SEARCHES_QUERY_KEY } from '@/features/search/recent-searches';
import { searchSuggestions, SUGGEST_MIN, type Suggestion } from '@/features/search/suggestions';

const DEBOUNCE_MS = 250;

/**
 * Search (2003:2919). Opened from Home's search bar and "More", and from the
 * Results field (with the text and filters to keep). Recent searches, then
 * live suggestions while typing; submit to see Results.
 */
export default function SearchScreen() {
  const params = useLocalSearchParams<{ filters?: string }>();
  const base = decodeFilters(params.filters);
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const { place } = useUserPlace();
  const [text, setText] = useState(base.query ?? '');
  const [typed, setTyped] = useState(text);

  useEffect(() => {
    const t = setTimeout(() => setTyped(text), DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [text]);

  const recent = useQuery({ queryKey: RECENT_SEARCHES_QUERY_KEY, queryFn: getRecentSearches });
  const suggest = typed.trim().length >= SUGGEST_MIN;
  const city = place.city ?? null;
  const suggestions = useQuery({
    queryKey: ['search-suggestions', typed.trim().toLowerCase(), city],
    queryFn: () => searchSuggestions(typed, city),
    enabled: suggest,
    placeholderData: (prev) => prev,
  });

  const setRecent = (list: string[]) => queryClient.setQueryData(RECENT_SEARCHES_QUERY_KEY, list);

  // From Results: go back to it with the new text. From Home: show results in place of Search.
  const showResults = (f: SearchFilterState) => {
    const href = { pathname: '/search-results', params: { filters: encodeFilters(f) } } as const;
    if (params.filters) router.dismissTo(href);
    else router.replace(href);
  };

  const submit = (term: string) => {
    const query = term.trim();
    if (!query) return;
    void addRecentSearch(query).then(setRecent);
    showResults({ ...base, query });
  };

  const pick = (s: Suggestion) => {
    if (text.trim()) void addRecentSearch(text).then(setRecent);
    if (s.kind === 'listing') return openResult(s.item);
    // A category: results for it, without the half-typed text.
    if (s.chipKey) showResults({ ...base, query: null, categories: [s.chipKey], subcategory: null });
    else showResults({ ...base, query: null, subcategory: { slug: s.slugs[0] ?? '', label: s.label } });
  };

  const recentList = recent.data ?? [];
  const showCategories = recentList.length === 0 && !suggest;

  return (
    <View style={[styles.screen, { paddingTop: insets.top + v2Space.headerTop }]}>
      <View style={styles.header}>
        <BackButton />
        <SearchField
          value={text}
          onChangeText={setText}
          onClear={() => setText('')}
          onSubmitEditing={() => submit(text)}
          autoFocus
          placeholder="Search salons, tutors, trips"
          returnKeyType="search"
          autoCorrect={false}
          autoCapitalize="none"
          accessibilityLabel="Search shops, solo pros and group trips"
          style={styles.field}
        />
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + v2Space.titleBottom }]}
      >
        {recentList.length > 0 ? (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <V2Text variant="body16Bold" color="dark">
                Recent
              </V2Text>
              <Pressable
                onPress={() => void clearRecentSearches().then(setRecent)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel="Clear recent searches"
              >
                <V2Text variant="body14Bold" color="muted">
                  Clear
                </V2Text>
              </Pressable>
            </View>
            <View style={styles.chips}>
              {recentList.map((term) => (
                <Chip key={term} label={term} onPress={() => submit(term)} accessibilityLabel={`Search ${term}`} />
              ))}
            </View>
          </View>
        ) : null}

        {/* Not in Figma: with no recent searches yet, the Filters categories give a place to start. */}
        {showCategories ? (
          <View style={styles.section}>
            <V2Text variant="body16Bold" color="dark">
              Categories
            </V2Text>
            <View style={styles.chips}>
              {CATEGORY_CHIPS.map((c) => (
                <Chip key={c.key} label={c.label} onPress={() => showResults({ ...EMPTY_FILTERS, categories: [c.key] })} />
              ))}
            </View>
          </View>
        ) : null}

        {suggest ? (
          <SuggestionsCard
            text={typed}
            suggestions={suggestions.data ?? []}
            loading={suggestions.isFetching && !suggestions.data}
            onSearch={() => submit(text)}
            onPick={pick}
          />
        ) : null}
        {suggestions.isError && suggest ? (
          <V2Text variant="body14Medium" color="muted">
            Couldn’t load suggestions. Press search to see results.
          </V2Text>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: v2Search.fieldGap, paddingHorizontal: v2Space.screenX },
  field: { flex: 1 },
  content: { paddingHorizontal: v2Space.screenX, paddingTop: v2Search.headerToContent, gap: v2Search.blockGap },
  section: { gap: v2Search.sectionGap },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: v2Search.chipGap },
});
