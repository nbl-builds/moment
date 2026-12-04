import { LIMITS, recommendPlaceSchema, v2Colors, v2Opacity, v2Radii, v2Recommend as R, v2Sizes, v2Space } from '@moment/shared';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { showToast } from '@/components/toast';
import { Icon } from '@/components/ui';
import { BackButton, BottomSheet, Button, Chip, TextField, V2Text, v2TextStyle } from '@/components/v2';
import { useLoginSheet } from '@/features/auth/login-sheet-provider';
import { useSession } from '@/features/auth/use-session';
import { RECOMMEND_CATEGORIES, recommendCategoryLabel, useRecommendCategoryIds, type RecommendCategorySlug } from '@/features/recommend/categories';
import { api } from '@/lib/api';

type Field = 'name' | 'category' | 'area' | 'contact' | 'note';

/**
 * Recommend a place: details (2010:2502) with the category sheet (2010:2571).
 * Saves a `place_recommendations` row, then Thanks.
 */
export default function RecommendDetailsScreen() {
  const insets = useSafeAreaInsets();
  const session = useSession();
  const { openLoginSheet } = useLoginSheet();
  const { type: rawType } = useLocalSearchParams<{ type?: string }>();
  const type = rawType === 'solo_pro' ? 'solo_pro' : 'shop';
  const categoryIds = useRecommendCategoryIds();

  const [name, setName] = useState('');
  const [category, setCategory] = useState<RecommendCategorySlug | null>(null);
  const [area, setArea] = useState('');
  const [contact, setContact] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [sheet, setSheet] = useState(false);
  const [draft, setDraft] = useState<RecommendCategorySlug | null>(null);
  const [sending, setSending] = useState(false);

  const clear = (field: Field) => errors[field] && setErrors((e) => ({ ...e, [field]: undefined }));

  const submit = async () => {
    const label = recommendCategoryLabel(category ?? undefined);
    const id = category && category !== 'other' ? categoryIds.data?.[category] : undefined;
    const parsed = recommendPlaceSchema.safeParse({
      type,
      name,
      categoryId: category ? (id ?? 'other') : undefined,
      area,
      contact,
      // A chip whose category isn't in the database yet still reaches the team.
      note: category && category !== 'other' && !id ? [`Category: ${label}`, note.trim()].filter(Boolean).join('\n') : note,
    });
    if (!parsed.success) {
      const next: Partial<Record<Field, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] === 'categoryId' ? 'category' : (issue.path[0] as Field);
        next[key] ??= issue.message;
      }
      return setErrors(next);
    }
    if (!session) return openLoginSheet();
    setSending(true);
    try {
      await api.recommendPlace(parsed.data);
      router.replace({ pathname: '/recommend/thanks', params: { name: parsed.data.name, category: label ?? '', area: parsed.data.area } });
    } catch {
      showToast('Couldn’t send your recommendation. Try again.');
      setSending(false);
    }
  };

  const openSheet = () => {
    setDraft(category);
    setSheet(true);
  };

  return (
    <KeyboardAvoidingView style={styles.screen} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: v2Space.stack }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <BackButton />
        <View style={styles.content}>
          <V2Text variant="h2" color="dark" accessibilityRole="header">
            Tell us about it
          </V2Text>
          <View style={styles.typePill}>
            <V2Text variant="body12Bold" color="lime">
              {type === 'shop' ? 'Business' : 'Solo pro'}
            </V2Text>
          </View>

          <TextField
            label="Name"
            fill="card"
            value={name}
            onChangeText={(t) => {
              setName(t);
              clear('name');
            }}
            placeholder={type === 'shop' ? 'Little Chefs cooking class' : 'Ayesha Khan, makeup artist'}
            maxLength={LIMITS.recommendationName.max}
            autoCapitalize="words"
            returnKeyType="next"
            error={errors.name}
          />

          <View>
            <Label text="Category" />
            <Pressable
              onPress={openSheet}
              accessibilityRole="button"
              accessibilityLabel={`Category, ${recommendCategoryLabel(category ?? undefined) ?? 'not picked'}`}
              accessibilityHint={errors.category}
              style={({ pressed }) => [styles.field, Boolean(errors.category) && styles.fieldError, pressed && styles.pressed]}
            >
              <V2Text variant="body14Medium" color={category ? 'dark' : 'muted'} style={styles.flex} numberOfLines={1}>
                {recommendCategoryLabel(category ?? undefined) ?? 'Pick a category'}
              </V2Text>
              <V2Text variant="h3" color="muted">
                ›
              </V2Text>
            </Pressable>
            <FieldError text={errors.category} />
          </View>

          <TextField
            label="Where"
            fill="card"
            value={area}
            onChangeText={(t) => {
              setArea(t);
              clear('area');
            }}
            placeholder="F-6 Markaz, Islamabad"
            maxLength={200}
            leading={<Icon name="v2-pin-outline" size={v2Sizes.fieldIcon} v2Color="dark" />}
            error={errors.area}
          />

          <View>
            <Label text="Phone or Instagram" optional />
            <TextField
              fill="card"
              value={contact}
              onChangeText={(t) => {
                setContact(t);
                clear('contact');
              }}
              placeholder="@littlechefs.isb"
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={80}
              accessibilityLabel="Phone or Instagram, optional"
              error={errors.contact}
            />
          </View>

          <View>
            <Label text="Why you love it" optional />
            <TextInput
              value={note}
              onChangeText={(t) => {
                setNote(t);
                clear('note');
              }}
              placeholder="Kids’ baking classes on weekends, very friendly team."
              placeholderTextColor={v2Colors.muted}
              selectionColor={v2Colors.dark}
              multiline
              textAlignVertical="top"
              maxLength={LIMITS.recommendationNote}
              style={[v2TextStyle('body14Medium'), styles.note]}
              accessibilityLabel="Why you love it, optional"
            />
            <FieldError text={errors.note} />
          </View>
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + v2Space.titleBottom }]}>
        <Button label="Send recommendation" shape="pill" fullWidth loading={sending} onPress={() => void submit()} />
      </View>

      <BottomSheet
        visible={sheet}
        onRequestClose={() => setSheet(false)}
        title="Pick a category"
        subtitle="Pick the closest one. We can change it later."
        footer={
          <Button
            label="Done"
            shape="pill"
            fullWidth
            disabled={!draft}
            onPress={() => {
              setCategory(draft);
              clear('category');
              setSheet(false);
            }}
          />
        }
      >
        <View style={styles.chips} accessibilityRole="radiogroup">
          {RECOMMEND_CATEGORIES.map((c) => (
            <Chip key={c.slug} label={c.label} fill="bg" role="checkbox" selected={c.slug === draft} onPress={() => setDraft(c.slug)} />
          ))}
        </View>
      </BottomSheet>
    </KeyboardAvoidingView>
  );
}

function Label({ text, optional }: { text: string; optional?: boolean }) {
  return (
    <View style={styles.label}>
      <V2Text variant="body14Bold" color="dark">
        {text}
      </V2Text>
      {optional ? (
        <V2Text variant="body12Medium" color="muted">
          Optional
        </V2Text>
      ) : null}
    </View>
  );
}

function FieldError({ text }: { text?: string }) {
  return text ? (
    <V2Text variant="body12Medium" color="orangeText" style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
      {text}
    </V2Text>
  ) : null;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  pressed: { opacity: v2Opacity.pressed },
  flex: { flex: 1 },
  content: { gap: R.gap, marginTop: v2Space.titleTop },
  typePill: { alignSelf: 'flex-start', paddingHorizontal: R.typePillX, paddingVertical: R.typePillY, borderRadius: R.typePillRadius, backgroundColor: v2Colors.dark },
  label: { flexDirection: 'row', alignItems: 'baseline', gap: R.optionalGap, marginBottom: R.labelGap },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: v2Space.fieldIconGap,
    height: v2Sizes.field,
    paddingHorizontal: v2Space.fieldX - v2Sizes.border,
    borderRadius: v2Radii.field,
    borderWidth: v2Sizes.border,
    borderColor: 'transparent',
    backgroundColor: v2Colors.card,
  },
  fieldError: { borderColor: v2Colors.errorBorder, backgroundColor: v2Colors.orangeSoft },
  error: { marginTop: v2Space.fieldMessage },
  note: {
    height: R.noteHeight,
    paddingHorizontal: v2Space.fieldX,
    paddingTop: v2Space.fieldX,
    paddingBottom: v2Space.fieldX,
    borderRadius: v2Radii.field,
    backgroundColor: v2Colors.card,
    color: v2Colors.dark,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: R.chipGap },
  footer: { paddingHorizontal: v2Space.screenX, paddingTop: v2Space.stack },
});
