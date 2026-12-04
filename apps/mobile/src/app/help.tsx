import { v2Account as A, v2Colors, v2MenuExtras as X, v2Opacity, v2Radii, v2Space } from '@moment/shared';
import { router } from 'expo-router';
import { Fragment, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/ui';
import { BackButton, Chip, EmptyState, PageTitle, SearchField, V2Text } from '@/components/v2';
import { FAQ, FAQ_TOPICS, type FaqTopic } from '@/features/support/faq';

/**
 * Get help (2016:2560): search, topic chips, questions that open in place (one
 * at a time), then "Chat with Moment support" (the support chat).
 */
export default function HelpScreen() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState<FaqTopic>('bookings');
  const [openId, setOpenId] = useState<string | null>(FAQ[0]?.id ?? null);

  const q = query.trim().toLowerCase();
  // Searching looks through every topic.
  const items = q ? FAQ.filter((f) => `${f.question} ${f.answer}`.toLowerCase().includes(q)) : FAQ.filter((f) => f.topic === topic);

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: insets.bottom + v2Space.screenBottom }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <BackButton />
        <PageTitle title="How can we help?" />
        <View style={styles.content}>
          <SearchField
            variant="card"
            value={query}
            onChangeText={setQuery}
            onClear={() => setQuery('')}
            placeholder="Search help articles"
            returnKeyType="search"
            accessibilityLabel="Search help articles"
          />
          {q ? null : (
            <View style={styles.chips} accessibilityRole="tablist">
              {FAQ_TOPICS.map((t) => (
                <Chip
                  key={t.value}
                  label={t.label}
                  size="sm"
                  selected={t.value === topic}
                  onPress={() => {
                    setTopic(t.value);
                    setOpenId(FAQ.find((f) => f.topic === t.value)?.id ?? null);
                  }}
                />
              ))}
            </View>
          )}
          {items.length === 0 ? (
            <EmptyState title="No answers found" body="Try other words, or chat with us below." />
          ) : (
            <View style={styles.faq}>
              {items.map((f, i) => {
                const open = f.id === openId;
                return (
                  <Fragment key={f.id}>
                    {i > 0 ? <View style={styles.divider} /> : null}
                    <Pressable
                      onPress={() => setOpenId(open ? null : f.id)}
                      accessibilityRole="button"
                      accessibilityState={{ expanded: open }}
                      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
                    >
                      <View style={styles.question}>
                        <V2Text variant="body15Bold" color="dark" style={styles.flex}>
                          {f.question}
                        </V2Text>
                        <V2Text variant="h3" color={open ? 'dark' : 'muted'}>
                          {open ? '–' : '+'}
                        </V2Text>
                      </View>
                      {open ? (
                        <V2Text variant="body14Medium" color="muted">
                          {f.answer}
                        </V2Text>
                      ) : null}
                    </Pressable>
                  </Fragment>
                );
              })}
            </View>
          )}
          <Pressable
            onPress={() => router.push('/support')}
            accessibilityRole="button"
            accessibilityLabel="Chat with Moment support"
            style={({ pressed }) => [styles.contact, pressed && styles.pressed]}
          >
            <View style={styles.contactTile}>
              <Icon name="v2-chat" size={X.contactIcon} v2Color="dark" />
            </View>
            <View style={styles.text}>
              <V2Text variant="body15Bold" color="textOnDark">
                Chat with Moment support
              </V2Text>
              <V2Text variant="body12Medium" color="mutedOnDark">
                We’ll get back to you as soon as we can
              </V2Text>
            </View>
            <V2Text variant="h3" color="mutedOnDark">
              ›
            </V2Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  pressed: { opacity: v2Opacity.pressed },
  flex: { flex: 1 },
  content: { gap: v2Space.stack },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: X.chipGap },
  faq: { paddingHorizontal: X.faqX, paddingVertical: X.faqY, borderRadius: A.cardRadius, backgroundColor: v2Colors.card },
  divider: { height: X.divider, backgroundColor: v2Colors.bg },
  item: { gap: X.faqAnswerGap, paddingVertical: X.faqItemY },
  question: { flexDirection: 'row', alignItems: 'center', gap: X.linkGap },
  contact: { flexDirection: 'row', alignItems: 'center', gap: A.cardGap, padding: A.cardPadding, borderRadius: A.cardRadius, backgroundColor: v2Colors.dark },
  contactTile: { width: X.contactTile, height: X.contactTile, borderRadius: v2Radii.round, alignItems: 'center', justifyContent: 'center', backgroundColor: v2Colors.lime },
  text: { flex: 1, gap: v2Space.lineGap },
});
