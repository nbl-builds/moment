import type { AvatarPerson } from '@/components/v2';

// Bucket List parts with no backend yet (listed in docs/ROADMAP.md, "To wire after UI").
// Same signatures the real API will have, so swapping is a one-line change.

/**
 * People a list is shared with ("Invite to edit", 2000:4292) for the faces on
 * the List detail cover (1999:3281). Collaborators need a table (gap list,
 * data section); until then nobody else is on a list.
 */
export async function listCollaborators(_listId: string): Promise<AvatarPerson[]> {
  return [];
}

/**
 * "Invite to edit": friends who can add and remove places. Not built yet:
 * resolves false so the caller shows "coming soon".
 */
export async function inviteToEdit(_listId: string): Promise<boolean> {
  return false;
}

/**
 * Groups v2 (Phase 8): "Suggest to a group" (Save: choose 2000:3180), "Share"
 * on Plan it with your crew (1999:3162) and "Start a plan" (1999:3281).
 * Resolves false until Groups exist, so the caller shows "coming soon".
 */
export async function shareToGroup(_target: { listId?: string; itemId?: string }): Promise<boolean> {
  return false;
}
