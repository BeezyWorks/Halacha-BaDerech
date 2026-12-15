import { AppState, Platform } from 'react-native'

import { useAccountStore } from '../store/accountStore'
import { AccountApiError, type AccountUser, createAccountApi } from './api'
import { AUTH_URL, CALLBACK_PATH, NATIVE_CALLBACK_URL } from './config'
import { accountErrorMessage, SOCIAL_FAILED } from './errors'
import { appleSignIn, browserAuth, nativeAppleAvailable } from './nativeAuth'
import { applyLocalDoc, readLocalDoc, subscribeLocal, whenHydrated } from './snapshot'
import { createSyncEngine } from './sync'
import { loadCachedUser, loadSyncMeta, saveCachedUser, saveSyncMeta } from './syncStorage'
import { tokenStorage } from './tokenStorage'

/**
 * Accounts for the app, on the shared BeezyWorks Accounts service — the same
 * flows as the siddur (SiddurOneRN `src/account/controller.ts`):
 * - iOS: Apple's system sheet; Google in an auth session.
 * - Android: Apple and Google in a Custom Tab auth session.
 * - Web: a full-page redirect through the service and back to
 *   `/account/callback#ott=…`.
 * - Everywhere: email + password (verification required).
 * Authentication is by bearer token only (Keychain/Keystore on native,
 * localStorage on web).
 */

const api = createAccountApi({ tokens: tokenStorage })
const store = useAccountStore

const engine = createSyncEngine({
  api,
  readLocal: readLocalDoc,
  applyLocal: applyLocalDoc,
  subscribe: subscribeLocal,
  loadMeta: loadSyncMeta,
  saveMeta: saveSyncMeta,
  onState: (syncState) => store.setState({ syncState }),
  onSignedOut: () => {
    controller.endSession().catch(() => undefined)
  },
})

let visibilityHooked = false
function hookVisibility() {
  if (visibilityHooked) return
  visibilityHooked = true
  // On web, react-native-web maps this to `visibilitychange`.
  AppState.addEventListener('change', (state) => {
    if (state === 'active' && store.getState().status === 'signedIn')
      engine.pull().catch(() => undefined)
  })
}

const origin = () =>
  typeof window !== 'undefined' && window.location ? window.location.origin : ''

/** Where the service sends the browser after sign-in or verification: this
 * app's callback route, with a one-time token (web: fragment; native: query). */
const returnUrl = () =>
  Platform.OS === 'web' ? `${origin()}${CALLBACK_PATH}` : NATIVE_CALLBACK_URL
const handoffUrl = () => `${AUTH_URL}/handoff?return=${encodeURIComponent(returnUrl())}`

// Bumped whenever a session starts or ends, so a slow launch-time `restore`
// can't end a sign-in that finished while it waited (web social sign-in
// reloads the page on the callback route, where both run at once).
let sessionGeneration = 0

async function startSignedIn(user: AccountUser) {
  sessionGeneration++
  store.setState({ status: 'signedIn', user })
  await saveCachedUser(user)
  hookVisibility()
  await whenHydrated()
  await engine.start(user.id)
}

const handoffs = new Map<string, Promise<void>>()

const rethrow = (error: unknown): never => {
  throw new Error(accountErrorMessage(error))
}

export const controller = {
  /** On launch: pick the session back up, if there is one. */
  async restore() {
    const generation = sessionGeneration
    const superseded = () => generation !== sessionGeneration
    if (!(await tokenStorage.get())) {
      if (!superseded()) store.setState({ status: 'signedOut', user: null })
      return
    }
    const cached = await loadCachedUser()
    try {
      const user = await api.getSession()
      if (superseded()) return
      if (!user) return controller.endSession()
      await startSignedIn(user)
    } catch {
      if (superseded()) return
      if (!cached) {
        store.setState({ status: 'signedOut', user: null })
        return
      }
      // Offline at launch: keep the session, show who we were, and let the
      // engine retry on the next change or foreground.
      store.setState({ status: 'signedIn', user: cached })
      hookVisibility()
      await whenHydrated()
      await engine.start(cached.id)
    }
  },

  async signInWithEmail(email: string, password: string) {
    try {
      await startSignedIn(await api.signInEmail({ email, password }))
    } catch (error) {
      rethrow(error)
    }
  },

  async signUp(name: string, email: string, password: string) {
    try {
      // The verification link signs the user in on the auth domain and
      // comes back through the same handoff as social sign-in.
      await api.signUpEmail({
        name,
        email,
        password,
        callbackURL: Platform.OS !== 'web' || origin() ? handoffUrl() : undefined,
      })
    } catch (error) {
      rethrow(error)
    }
  },

  async requestPasswordReset(email: string) {
    try {
      await api.requestPasswordReset({
        email,
        redirectTo: `${AUTH_URL}/reset-password`,
      })
    } catch (error) {
      rethrow(error)
    }
  },

  /** Resolves true when signed in, false when the user cancelled (or, on
   * web, the page is navigating away to the provider). */
  async signInWithProvider(provider: 'google' | 'apple'): Promise<boolean> {
    if (Platform.OS === 'web') {
      // First-party on the auth origin: its OAuth state cookie would be
      // dropped on a cross-site fetch.
      window.location.assign(
        `${AUTH_URL}/start/${provider}?return=${encodeURIComponent(returnUrl())}`,
      )
      return false
    }
    if (provider === 'apple' && (await nativeAppleAvailable())) {
      let credential
      try {
        credential = await appleSignIn()
      } catch {
        throw new Error(SOCIAL_FAILED)
      }
      if (!credential) return false
      try {
        await startSignedIn(await api.signInWithAppleToken(credential))
      } catch (error) {
        rethrow(error)
      }
      return true
    }
    let result
    try {
      result = await browserAuth(provider)
    } catch {
      throw new Error(SOCIAL_FAILED)
    }
    if (result.kind === 'cancelled') return false
    if (!result.ott) throw new Error(SOCIAL_FAILED)
    await controller.completeHandoff(result.ott)
    return true
  },

  /** Finishes a browser sign-in from the callback's one-time token. The
   * token can arrive twice (the auth session's result and the deep link), so
   * one exchange per token is shared. */
  completeHandoff(token: string): Promise<void> {
    let exchange = handoffs.get(token)
    if (!exchange) {
      exchange = api.verifyOneTimeToken(token).then(startSignedIn, rethrow)
      handoffs.set(token, exchange)
    }
    return exchange
  },

  async signOut() {
    // Push anything pending first, so it isn't stranded on this device.
    await engine.flush().catch(() => undefined)
    try {
      await api.signOut()
    } catch {
      // Signing out locally is what matters.
    }
    await controller.endSession()
  },

  /** Drops the local session. This device keeps its data as it is. */
  async endSession(forgetSync = false) {
    sessionGeneration++
    await engine.stop(forgetSync)
    await tokenStorage.clear()
    await saveCachedUser(null)
    store.setState({ status: 'signedOut', user: null, syncState: 'idle' })
  },

  /** Pulls (and merges) from the server now: the Account screen's "Sync now". */
  syncNow: () => engine.pull(),

  hasPassword: () => api.hasPassword(),

  async updateName(name: string) {
    const { user } = store.getState()
    if (!user) return
    try {
      await api.updateName(name)
    } catch (error) {
      rethrow(error)
    }
    const renamed = { ...user, name }
    store.setState({ user: renamed })
    await saveCachedUser(renamed)
  },

  /** Deletes the account (for every Baderech app) and what it stored. */
  async deleteAccount(password?: string) {
    try {
      await api.deleteUser({ password })
    } catch (error) {
      if (error instanceof AccountApiError && error.code === 'SESSION_EXPIRED')
        throw new SessionExpiredError()
      rethrow(error)
    }
    await controller.endSession(true)
  },
}

/** Delete needs a fresher sign-in (or the password). */
export class SessionExpiredError extends Error {
  constructor() {
    super('Session expired')
    this.name = 'SessionExpiredError'
  }
}
