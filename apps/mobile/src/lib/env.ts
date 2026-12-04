import Constants from 'expo-constants';

export type AppEnv = 'development' | 'staging' | 'production';

/** Which backend and build this is (EXPO_PUBLIC_APP_ENV; see app.config.ts and docs/STAGING.md). */
export const APP_ENV: AppEnv = (['development', 'staging', 'production'] as const).includes(process.env.EXPO_PUBLIC_APP_ENV as AppEnv)
  ? (process.env.EXPO_PUBLIC_APP_ENV as AppEnv)
  : 'development';

/** Android needs a Google Maps key for react-native-maps; set in the build (GOOGLE_MAPS_ANDROID_API_KEY). */
export const GOOGLE_MAPS_CONFIGURED: boolean = Boolean(Constants.expoConfig?.extra?.googleMapsConfigured);

/** react-native-maps can render: always on iOS (Apple Maps); on Android only with a Google Maps key. */
export const MAPS_AVAILABLE: boolean = process.env.EXPO_OS !== 'android' || GOOGLE_MAPS_CONFIGURED;

/** Business portal on staging (docs/STAGING.md). */
const STAGING_WEB_URL = 'https://moment-web-staging.work-nabeelahmed.workers.dev';

/**
 * "List your business" > Get started opens the business portal sign-up.
 * EXPO_PUBLIC_BUSINESS_PORTAL_URL overrides it; development and staging use the
 * staging portal, production has none until the live portal exists.
 */
export const BUSINESS_SIGNUP_URL: string | null = process.env.EXPO_PUBLIC_BUSINESS_PORTAL_URL
  ? `${process.env.EXPO_PUBLIC_BUSINESS_PORTAL_URL.replace(/\/$/, '')}/business/signup`
  : APP_ENV === 'production'
    ? null
    : `${STAGING_WEB_URL}/business/signup`;
