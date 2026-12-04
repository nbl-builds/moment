// Old (pre-v2) Bucket List measurements. The v2 Bucket List uses `v2BucketList`
// tokens; these remain only for NameSheet and SheetOption, which the old Group
// screen (Groups v2, Phase 8) and Payment methods (Menu phase) still use.
// Remove this file with those screens.

export const BUCKET = {
  inset: 20,
  /** Sheet option rows (68pt, radius 15). */
  option: { height: 68, radius: 15, gap: 20, iconInset: 19, textLeft: 67 },
  /** "Give it a name" (24:1444): title 21 below the top, field 29 below it, button 34 below. */
  nameSheet: { top: 21, titleToField: 29, fieldToButton: 34, field: { padding: 18, radius: 15 } },
} as const;
