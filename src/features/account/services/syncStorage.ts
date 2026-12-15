import AsyncStorage from '@react-native-async-storage/async-storage'

import type { AccountUser } from './api'
import type { SyncMeta } from './sync'

const USER_KEY = 'halacha-account-user'
/** Per account, and kept after sign-out: the merge base is what stops a
 * re-sign-in from counting this device's learning twice. */
const metaKey = (userId: string) => `halacha-account-sync:${userId}`

async function read<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch {
    return null
  }
}

async function write(key: string, value: unknown | null) {
  try {
    if (value === null) await AsyncStorage.removeItem(key)
    else await AsyncStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Losing this only costs a fresh merge against the server.
  }
}

export const loadSyncMeta = (userId: string) => read<SyncMeta>(metaKey(userId))
export const saveSyncMeta = (userId: string, meta: SyncMeta | null) => write(metaKey(userId), meta)

/** The last signed-in user, so the card can show while offline at launch. */
export const loadCachedUser = () => read<AccountUser>(USER_KEY)
export const saveCachedUser = (user: AccountUser | null) => write(USER_KEY, user)
