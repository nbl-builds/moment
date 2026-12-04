import type { AvatarPerson } from '@/components/v2';
import { api } from '@/lib/api';
import type { Face } from '../queries';

/** A profile (or RPC face) as an AvatarStack person. */
export const toAvatar = (p: Face): AvatarPerson => {
  const url = api.media.url(p.avatar_url);
  return { id: p.id, name: p.display_name, photo: url ? { uri: url } : null };
};

/** A group cover as an image source, or null for the placeholder fill. */
export const coverSource = (ref: string | null | undefined) => {
  const url = api.media.url(ref);
  return url ? { uri: url } : null;
};
