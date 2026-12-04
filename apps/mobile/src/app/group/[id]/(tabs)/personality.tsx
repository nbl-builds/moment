import { groupPersonality, typeByCode, v2Colors, v2Quiz as q, v2Radii, v2Space, type QuizScores } from '@moment/shared';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { ScreenStatusBar } from '@/lib/status-bar';
import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton, EmptyState, PageTitle, V2Text } from '@/components/v2';
import { firstName } from '@/features/groups/labels';
import { useGroup, useGroupPicks, useMembership } from '@/features/groups/queries';
import { TypeBadge } from '@/features/quiz/components/type-badge';
import { useGroupQuizMembers } from '@/features/quiz/queries';

/** A badge younger than this is "new, so we're still learning". */
const NEW_BADGE_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Group: Group personality (1983:3881), opened from "See your group's type" on
 * For you. The group's type comes from the members' latest quiz scores, the
 * mix splits them over Pace and Setting, and the note says how well the
 * top pick fits.
 */
export default function GroupPersonalityScreen() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const group = useGroup(id);
  const { me, active } = useMembership(group.data);
  const quiz = useGroupQuizMembers(id);
  const picks = useGroupPicks(id);
  const [now] = useState(() => Date.now());

  const rows = quiz.data ?? [];
  const byUser = new Map(rows.map((r) => [r.user_id, r]));
  const people = active.map((m) => {
    const row = byUser.get(m.user_id);
    return {
      id: m.user_id,
      name: m.user_id === me ? 'You' : firstName(m.profile?.display_name),
      photo: m.profile?.avatar_url ?? null,
      type: row ? typeByCode(row.type_code) : undefined,
      isNew: row ? now - Date.parse(row.taken_at) < NEW_BADGE_MS : false,
    };
  });
  const scores: QuizScores[] = rows.map((r) => ({ pace: r.pace, setting: r.setting, company: r.company, style: r.style }));
  const personality = groupPersonality(scores);

  const notes: string[] = [];
  const top = picks.data?.[0];
  if (top) notes.push(`Picks fit ${top.fits} of ${top.members} ${top.members === 1 ? 'person' : 'people'}.`);
  const fresh = people.filter((p) => p.isNew);
  if (fresh.length) {
    const who = fresh.map((p) => (p.name === 'You' ? 'your' : `${p.name}'s`));
    notes.push(`${who.join(' and ').replace(/^your/, 'Your')} ${fresh.length === 1 ? 'badge is' : 'badges are'} new, so we're still learning.`);
  }
  const missing = people.filter((p) => !p.type);
  if (missing.length) {
    notes.push(
      `${missing.map((p) => p.name).join(', ')} ${missing.length === 1 && missing[0]!.name !== 'You' ? "hasn't" : "haven't"} taken the Adventure Quiz yet.`,
    );
  }

  let body;
  if (quiz.isPending || !group.data) {
    body = <ActivityIndicator color={v2Colors.dark} />;
  } else if (quiz.isError) {
    body = <EmptyState title="Couldn’t load your group’s type" body="Check your connection and try again." action={{ label: 'Try again', onPress: () => void quiz.refetch() }} />;
  } else if (!personality) {
    body = (
      <EmptyState
        title="No badges yet"
        body="Your group's type is built from everyone's Adventure Quiz badge. Take it first and invite the others to."
        action={{ label: 'Take the quiz', onPress: () => router.push('/quiz') }}
      />
    );
  } else {
    body = (
      <View style={styles.content}>
        <View style={styles.hero}>
          <V2Text variant="body14Medium" color="mutedOnDark">
            You’re a
          </V2Text>
          <V2Text variant="h1" color="lime" align="center" accessibilityRole="header">
            {personality.name}
          </V2Text>
          <V2Text variant="body14Medium" color="mutedOnDark" align="center">
            {personality.tagline}
          </V2Text>
          <View style={styles.faces}>
            {people.map((p) => (
              <View key={p.id} style={styles.person} accessible accessibilityLabel={p.type ? `${p.name}, ${p.type.name}` : `${p.name}, no type yet`}>
                <View style={styles.faceFrame}>
                  <View style={styles.face}>
                    {p.photo ? (
                      <Image source={p.photo} style={StyleSheet.absoluteFill} contentFit="cover" />
                    ) : (
                      <V2Text variant="body16Bold" color="dark">
                        {p.name.charAt(0).toUpperCase()}
                      </V2Text>
                    )}
                  </View>
                  {p.type ? (
                    <View style={styles.faceBadge}>
                      <TypeBadge initials={p.type.initials} size={q.badgeMember} />
                    </View>
                  ) : null}
                </View>
                <V2Text variant="body12Bold" color="textOnDark" numberOfLines={1}>
                  {p.name}
                </V2Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.mix}>
          <V2Text variant="body16Bold" color="dark">
            Group mix
          </V2Text>
          {personality.mix.map((m) => (
            <View key={m.label} style={styles.mixRow} accessible accessibilityLabel={`${m.label}: ${m.percent}%`}>
              <View style={styles.mixLabels}>
                <V2Text variant="body14SemiBold" color="dark">
                  {m.label}
                </V2Text>
                <V2Text variant="body14Bold" color="dark">
                  {`${m.percent}%`}
                </V2Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${m.percent}%` }]} />
              </View>
            </View>
          ))}
        </View>

        {notes.length ? (
          <View style={styles.note}>
            <V2Text variant="body12Medium" color="dark">
              {notes.join(' ')}
            </V2Text>
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <View style={styles.screen}>
      <ScreenStatusBar style="dark" />
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + v2Space.headerTop, paddingHorizontal: v2Space.screenX, paddingBottom: v2Space.screenBottom }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={quiz.isRefetching} onRefresh={() => void Promise.all([quiz.refetch(), picks.refetch()])} tintColor={v2Colors.dark} />}
      >
        <BackButton />
        <PageTitle title="Your group’s type" subtitle={`${group.data?.name ?? 'Your group'} · built from everyone’s badges`} />
        {body}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: v2Colors.bg },
  content: { gap: v2Space.stack },
  hero: {
    alignItems: 'center',
    gap: q.groupGap,
    paddingHorizontal: q.groupX,
    paddingVertical: q.groupY,
    borderRadius: q.statsRadius,
    backgroundColor: v2Colors.dark,
  },
  faces: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: q.facesGap },
  person: { alignItems: 'center', gap: q.mixRowGap, maxWidth: q.faceFrame + q.facesGap },
  faceFrame: { width: q.faceFrame, height: q.faceFrame },
  face: {
    width: q.face,
    height: q.face,
    borderRadius: v2Radii.round,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.bg,
  },
  faceBadge: { position: 'absolute', left: q.faceBadgeAt, top: q.faceBadgeAt },
  mix: { gap: q.mixGap, padding: q.mixPadding, borderRadius: q.statsRadius, backgroundColor: v2Colors.card },
  mixRow: { gap: q.mixRowGap },
  mixLabels: { flexDirection: 'row', justifyContent: 'space-between' },
  track: { height: q.mixBar, borderRadius: q.mixBarRadius, overflow: 'hidden', backgroundColor: v2Colors.mutedOnDark },
  fill: { height: q.mixBar, borderRadius: q.mixBarRadius, backgroundColor: v2Colors.dark },
  note: { paddingHorizontal: q.noteX, paddingVertical: q.noteY, borderRadius: q.noteRadius, backgroundColor: v2Colors.limeSoft },
});
