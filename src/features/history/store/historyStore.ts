import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { zustandStorage } from '@/lib/storage/zustandStorage'
import { type SeifLocation, sameLocation } from '../../halacha/types'

/** Where the user last was, so Home can take them back. `at` (epoch ms) lets sync keep the most
 * recent device's place; entries from before it was recorded have none. */
export type LastLocation = SeifLocation & { at?: number }

export const RECENT_LOCATIONS_LIMIT = 5

interface HistoryState {
  lastLocation: LastLocation | null
  /** Locations the user has opened, most recent first, capped at `RECENT_LOCATIONS_LIMIT`. */
  recentLocations: LastLocation[]
  setLastLocation: (location: SeifLocation) => void
}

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
            recentLocations: [
              lastLocation,
              ...state.recentLocations.filter((recent) => !sameLocation(recent, lastLocation)),
            ].slice(0, RECENT_LOCATIONS_LIMIT),
          }
        }),
    }),
    { name: 'halacha-history', storage: zustandStorage },
  ),
)
