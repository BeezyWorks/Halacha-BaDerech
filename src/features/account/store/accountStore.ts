import { create } from 'zustand'

import type { AccountUser } from '../services/api'
import type { SyncState } from '../services/sync'

export type AccountStatus = 'loading' | 'signedOut' | 'signedIn'

interface AccountState {
  status: AccountStatus
  user: AccountUser | null
  syncState: SyncState
  /** Delete was refused for a stale session; ask again once signed in. */
  resumeDelete: boolean
}

/** Session and sync status. Not persisted through zustand: the session lives
 * in the token store and `syncStorage`, and is restored by the controller. */
export const useAccountStore = create<AccountState>()(() => ({
  status: 'loading',
  user: null,
  syncState: 'idle',
  resumeDelete: false,
}))
