/** Base URL of the BeezyWorks Accounts service (Better Auth on Cloudflare),
 * shared by every Baderech app — see BeezyWorksAccounts' README. */
export const AUTH_URL = (process.env.EXPO_PUBLIC_AUTH_URL ?? 'https://auth.baderech.app').replace(
  /\/$/,
  '',
)

/** This app's record in the account's per-app data store (`/api/data/halacha`). */
export const DATA_NAMESPACE = 'halacha'

/** The app route a browser sign-in or an email-verification link returns to. */
export const CALLBACK_PATH = '/account/callback'

/** Where the auth service returns the native app:
 * `halachabaderech://account/callback?ott=<token>` (or `?error=<code>`).
 * The `halachabaderech://` scheme must be in the service's `TRUSTED_ORIGINS`. */
export const NATIVE_CALLBACK_URL = `halachabaderech:/${CALLBACK_PATH}`
