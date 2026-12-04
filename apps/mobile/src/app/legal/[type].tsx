import { v2Colors, v2Space } from '@moment/shared';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, EmptyState, PageTitle } from '@/components/v2';
import { Markdown } from '@/features/profile/components/markdown';
import { api } from '@/lib/api';

const TITLES = {
  privacy: 'Privacy policy',
  terms: 'Terms and conditions',
} as const;
type LegalType = keyof typeof TITLES;

const isLegalType = (t: string | undefined): t is LegalType => t === 'privacy' || t === 'terms';
const DATE = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Karachi' });

/** Privacy policy (2016:2875) and Terms (2016:2919): the latest published `legal_documents` row in one card. */
export default function LegalScreen() {
  const { type } = useLocalSearchParams<{ type: string }>();
  const insets = useSafeAreaInsets();
  const valid = isLegalType(type);
  const doc = useQuery({
    queryKey: ['legal', type],
    queryFn: () => api.catalog.getLegalDocument(type as LegalType),
    enabled: valid,
    staleTime: 60 * 60 * 1000,
  });

  const title = valid ? TITLES[type] : 'Legal';
  const updated = doc.data?.published_at ? `Last updated ${DATE.format(new Date(doc.data.published_at))}` : undefined;

  let body;
  if (!valid) body = <EmptyState title="This page doesn’t exist" />;
  else if (doc.isPending) body = <ActivityIndicator color={v2Colors.dark} />;
  else if (doc.isError)
    body = <EmptyState title="Couldn’t load this page" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void doc.refetch() }} />;
  else if (!doc.data) body = <EmptyState title="Not published yet" body="Check back soon." />;
  else body = <Markdown source={doc.data.body} />;

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: insets.bottom + v2Space.screenBottom }}
        showsVerticalScrollIndicator={false}
      >
        <BackButton />
        <PageTitle title={title} subtitle={updated} />
        {body}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
});
