import { v2Colors, v2Menu as M, v2Radii } from '@moment/shared';
import * as Clipboard from 'expo-clipboard';
import { Linking, Platform, Share, StyleSheet, View } from 'react-native';
import { showToast } from '@/components/toast';
import { Icon, type IconName } from '@/components/ui';
import { BottomSheet, ListRow, V2Text } from '@/components/v2';
import { useSession } from '@/features/auth/use-session';
import type { SaveTarget } from '@/features/bucket-list/queries';
import { useSuggestSheet, type SuggestPreview } from '@/features/groups/suggest-sheet';

/** Let the sheet slide away before another sheet or app opens. */
const SHEET_SWAP_MS = 300;

interface ShareSheetProps {
  visible: boolean;
  onClose: () => void;
  /** e.g. "Saffron Spa & Wellness on Moment" */
  title: string;
  /** Link to the page. */
  url: string;
  /** What "Suggest to a group" suggests. */
  target: SaveTarget;
  preview: SuggestPreview;
}

/**
 * Share a business or solo pro (v2; no Figma frame, in the style of the Menu
 * rows 2015:2592): Suggest to a group first, then WhatsApp, Messages, Copy link
 * and More. Apps that aren't installed fall back to the system share sheet.
 */
export function ShareSheet({ visible, onClose, title, url, target, preview }: ShareSheetProps) {
  const signedIn = Boolean(useSession());
  const { openSuggest } = useSuggestSheet();
  const message = `${title}: ${url}`;
  const text = encodeURIComponent(message);

  const after = (fn: () => void | Promise<void>) => () => {
    onClose();
    setTimeout(() => void fn(), SHEET_SWAP_MS);
  };
  const more = async () => {
    try {
      await Share.share({ message });
    } catch {
      showToast('Couldn’t open sharing');
    }
  };
  const openApp = (link: string, app: string) => () =>
    Linking.openURL(link).catch(() => {
      showToast(`${app} isn’t available on this phone`);
      void more();
    });

  const rows: { key: string; title: string; subtitle?: string; icon: IconName; onPress: () => void }[] = [
    {
      key: 'group',
      title: 'Suggest to a group',
      subtitle: signedIn ? 'Your group votes on it in the chat' : 'Sign in to plan with your groups',
      icon: 'v2-users',
      onPress: after(() => openSuggest({ target, preview })),
    },
    { key: 'whatsapp', title: 'WhatsApp', icon: 'v2-chat-bubble', onPress: after(openApp(`whatsapp://send?text=${text}`, 'WhatsApp')) },
    { key: 'sms', title: 'Messages', icon: 'share-sms', onPress: after(openApp(`sms:${Platform.OS === 'ios' ? '&' : '?'}body=${text}`, 'Messages')) },
    {
      key: 'copy',
      title: 'Copy link',
      icon: 'share-link-copy',
      onPress: after(async () => {
        try {
          await Clipboard.setStringAsync(url);
          showToast('Link copied');
        } catch {
          showToast('Couldn’t copy the link');
        }
      }),
    },
    { key: 'more', title: 'More', icon: 'share-more', onPress: after(more) },
  ];

  return (
    <BottomSheet visible={visible} onRequestClose={onClose} title="Share" subtitle={preview.name} accessibilityLabel="Share">
      <View>
        {rows.map((r) => (
          <ListRow
            key={r.key}
            title={r.title}
            subtitle={r.subtitle}
            onPress={r.onPress}
            leading={
              <View style={styles.icon}>
                <Icon name={r.icon} size={M.rowIcon} v2Color="dark" />
              </View>
            }
            trailing={
              <V2Text variant="h3" color="muted" accessible={false}>
                ›
              </V2Text>
            }
          />
        ))}
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  icon: {
    width: M.rowIconCircle,
    height: M.rowIconCircle,
    borderRadius: v2Radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: v2Colors.bg,
  },
});
