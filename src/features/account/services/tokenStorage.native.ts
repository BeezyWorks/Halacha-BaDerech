import * as SecureStore from 'expo-secure-store'
import type { TokenStorage } from './tokenStorage'

const KEY = 'halacha-account-token'

// Keychain (iOS) / Keystore-backed encrypted prefs (Android). Readable after
// the first unlock so a foreground pull works while the phone is locked-ish,
// and never copied to another device or a backup.
const OPTIONS: SecureStore.SecureStoreOptions = {
  keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY,
}

export const tokenStorage: TokenStorage = {
  get: async () => {
    try {
      return await SecureStore.getItemAsync(KEY, OPTIONS)
    } catch {
      // Unreadable (e.g. Keystore invalidated): behave as signed out.
      return null
    }
  },
  set: async (token) => {
    // A token that cannot be stored must fail the sign-in rather than leave
    // a session that vanishes on the next launch.
    await SecureStore.setItemAsync(KEY, token, OPTIONS)
  },
  clear: async () => {
    try {
      await SecureStore.deleteItemAsync(KEY, OPTIONS)
    } catch {
      // Nothing stored, or the store is unavailable.
    }
  },
}
