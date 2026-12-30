import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { zustandStorage } from '@/lib/storage/zustandStorage'
import type { SeifLocation } from '../../halacha/types'

/** Where the user last was, so Home can take them back. `at` (epoch ms) lets sync keep the most
 * recent device's place; entries from before it was recorded have none. */
export type LastLocation = SeifLocation & { at?: number }

export const RECENT_LOCATIONS_LIMIT = 5

interface HistoryState {
  lastLocation: LastLocation | null
  /** Where the user has been, one place per siman, most recent first, capped at `RECENT_LOCATIONS_LIMIT`. */
  recentLocations: LastLocation[]
  setLastLocation: (location: SeifLocation) => void
}

/** Keeps the first (latest) place in each siman, so reading through one doesn't push out the rest. */
const onePerSiman = (locations: LastLocation[]) =>
  locations.filter(
    (l, i) => locations.findIndex((m) => m.sefer === l.sefer && m.siman === l.siman) === i,
  )

export const useHistoryStore = create<HistoryState>()(
  persist(
    (set) => ({
      lastLocation: null,
      recentLocations: [],
      setLastLocation: ({ sefer, siman, seif }) =>
        set((state) => {
          const lastLocation = { sefer, siman, seif, at: Date.now() }
          return {
            lastLocation,
            recentLocations: onePerSiman([lastLocation, ...state.recentLocations]).slice(
              0,
              RECENT_LOCATIONS_LIMIT,
            ),
          }
        }),
    }),
    { name: 'halacha-history', storage: zustandStorage },
  ),
)
