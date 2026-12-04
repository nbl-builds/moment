import { Share } from 'react-native';
import { inviteLink } from './labels';

/** "+ Invite" / "Share": the invite link with the 8-character code. */
export const shareInvite = (g: { name: string; invite_code: string }) =>
  void Share.share({ message: `Join ${g.name} on Moment: ${inviteLink(g.invite_code)}\nInvite code: ${g.invite_code}` }).catch(() => undefined);
