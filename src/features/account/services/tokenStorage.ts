/**
 * Where the bearer token lives. Web: localStorage (every access is wrapped:
 * it throws or comes back empty in private windows and with blocked site
 * data). Native has its own file, `tokenStorage.native.ts`.
 */
export interface TokenStorage {
  get(): Promise<string | null>
  set(token: string): Promise<void>
  clear(): Promise<void>
}

const KEY = 'halacha-account-token'

export const tokenStorage: TokenStorage = {
  get: async () => {
    try {
      return window.localStorage.getItem(KEY)
    } catch {
      return null
    }
  },
  set: async (token) => {
    try {
      window.localStorage.setItem(KEY, token)
    } catch {
      // The session lasts until the page closes; nothing else to do.
    }
  },
  clear: async () => {
    try {
      window.localStorage.removeItem(KEY)
    } catch {
      // Nothing stored, or storage is unavailable.
    }
  },
}
