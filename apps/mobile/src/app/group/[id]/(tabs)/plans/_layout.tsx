import { v2Colors } from '@moment/shared';
import { Stack } from 'expo-router';

/**
 * Plans tab (Phase 8c): the list, Plan detail and Checklist stack here so the
 * group bar stays under them, as in Figma. Create plan and Split payment are
 * pushed over the tabs (no bar).
 */
export default function PlansStackLayout() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: v2Colors.bg } }} />;
}
