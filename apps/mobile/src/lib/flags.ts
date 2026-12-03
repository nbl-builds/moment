/**
 * Feature flags read from EXPO_PUBLIC_* variables at build time (restart Metro
 * after changing them in apps/mobile/.env.local).
 */

/**
 * Phone sign-in and the code screens (Login phone 2008:2993, codes 2008:3135 ..
 * 2008:3293). Off until an SMS provider is chosen; sign-in is email first.
 */
export const PHONE_AUTH_ENABLED: boolean = process.env.EXPO_PUBLIC_PHONE_AUTH === '1';
