import { v2Colors, v2MenuExtras as X, v2Radii } from '@moment/shared';
import { StyleSheet, View } from 'react-native';
import { V2Text } from '@/components/v2';

// A tiny Markdown renderer for the legal documents (Terms, Privacy): `#` and
// `##` headings, paragraphs, `- ` lists and **bold**. Nothing else is needed,
// so no dependency. v2 look: Privacy policy 2016:2875, Terms 2016:2919.

type Block = { kind: 'h1' | 'h2' | 'p'; text: string } | { kind: 'list'; items: string[] };

export function parseMarkdown(source: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: string[] | null = null;

  const flush = () => {
    if (paragraph.length) blocks.push({ kind: 'p', text: paragraph.join(' ') });
    if (list) blocks.push({ kind: 'list', items: list });
    paragraph = [];
    list = null;
  };

  for (const raw of source.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line) {
      flush();
    } else if (line.startsWith('## ')) {
      flush();
      blocks.push({ kind: 'h2', text: line.slice(3).trim() });
    } else if (line.startsWith('# ')) {
      flush();
      blocks.push({ kind: 'h1', text: line.slice(2).trim() });
    } else if (/^[-*] /.test(line)) {
      if (paragraph.length) flush();
      (list ??= []).push(line.slice(2).trim());
    } else if (list) {
      // A wrapped list line continues the last item.
      list[list.length - 1] += ` ${line}`;
    } else {
      paragraph.push(line);
    }
  }
  flush();
  return blocks;
}

/** Splits `**bold**` spans out of a line. */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith('**') && part.endsWith('**') ? (
          <V2Text key={i} variant="body14Bold" color="dark">
            {part.slice(2, -2)}
          </V2Text>
        ) : (
          part
        ),
      )}
    </>
  );
}

type Section = { heading: string | null; blocks: Block[] };

/** Groups blocks under their `##` heading; text before the first one has no heading. A leading `#` title is dropped (the page shows it). */
function sections(source: string): Section[] {
  const blocks = parseMarkdown(source);
  const out: Section[] = [];
  for (const block of blocks) {
    if (block.kind === 'h1' && out.length === 0) continue;
    if (block.kind === 'h1' || block.kind === 'h2') out.push({ heading: block.text, blocks: [] });
    else if (out.length === 0) out.push({ heading: null, blocks: [block] });
    else out[out.length - 1]?.blocks.push(block);
  }
  return out;
}

/** A legal document in one white card: numbered headings ("1. What we collect"), Medium 14 grey text. */
export function Markdown({ source }: { source: string }) {
  let n = 0;
  return (
    <View style={styles.card}>
      {sections(source).map((section, i) => (
        <View key={i} style={styles.section}>
          {section.heading ? (
            <V2Text variant="body16Bold" color="dark" accessibilityRole="header">
              {`${++n}. ${section.heading.replace(/^\d+\.\s*/, '')}`}
            </V2Text>
          ) : null}
          {section.blocks.map((block, j) =>
            block.kind === 'list' ? (
              <View key={j} style={styles.list}>
                {block.items.map((item, k) => (
                  <View key={k} style={styles.item}>
                    <View style={styles.bullet} />
                    <V2Text variant="body14Medium" color="muted" style={styles.flex}>
                      <Inline text={item} />
                    </V2Text>
                  </View>
                ))}
              </View>
            ) : (
              <V2Text key={j} variant="body14Medium" color="muted">
                <Inline text={block.text} />
              </V2Text>
            ),
          )}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: X.legalGap, padding: X.legalPadding, borderRadius: v2Radii.card, backgroundColor: v2Colors.card },
  section: { gap: X.legalHeadingGap },
  list: { gap: X.legalHeadingGap },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: X.chipGap },
  bullet: { width: X.legalBullet, height: X.legalBullet, borderRadius: v2Radii.round, marginTop: X.legalBulletTop, backgroundColor: v2Colors.muted },
  flex: { flex: 1 },
});
