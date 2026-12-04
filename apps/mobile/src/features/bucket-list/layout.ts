// Old (pre-v2) Bucket List measurements. The v2 Bucket List uses `v2BucketList`
// tokens; these remain only for SheetOption, which Payment methods still uses.
// Remove this file with that screen (Menu phase).

export const BUCKET = {
  inset: 20,
  /** Sheet option rows (68pt, radius 15). */
  option: { height: 68, radius: 15, gap: 20, iconInset: 19, textLeft: 67 },
} as const;
