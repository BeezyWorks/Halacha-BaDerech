import { useBookmarksStore } from '@/features/bookmarks/store/bookmarksStore'
import { locationKey } from '@/features/halacha/types'
import { useHistoryStore } from '@/features/history/store/historyStore'
import { useNotesStore } from '@/features/notes/store/notesStore'
import { pickKnown } from '@/features/settings/dataBackup'
import { useCommentaryStore } from '@/features/settings/store/commentaryStore'
import { type ChelekWork, usePreferencesStore } from '@/features/settings/store/preferencesStore'

import { SYNC_DOC_VERSION, type SyncDoc, type SyncedPreferences } from './merge'

/**
 * The bridge between the synced record and the app's own persisted stores.
 * Device-only state is not synced: the Home tab last selected and the seif
 * panel's split, which are about this screen rather than you.
 */

const stores = [
  usePreferencesStore,
  useCommentaryStore,
  useBookmarksStore,
  useNotesStore,
  useHistoryStore,
]

/** Resolves once every synced store has read its saved state from disk, so a
 * sync never mistakes "not loaded yet" for "empty". */
export function whenHydrated(): Promise<void> {
  return Promise.all(
    stores.map(
      (store) =>
        new Promise<void>((resolve) => {
          if (store.persist.hasHydrated()) resolve()
          else {
            const unsubscribe = store.persist.onFinishHydration(() => {
              unsubscribe()
              resolve()
            })
          }
        }),
    ),
  ).then(() => undefined)
}

/** The preference store's keys that sync (with `workFor`, checked on its own). */
const PREFERENCE_KEYS = ['theme', 'content', 'commentaryTypeface', 'english', 'nikud']
const CHELEK_WORKS: readonly string[] = ['sa', 'mb', 'ahs'] satisfies ChelekWork[]

export function readLocalDoc(): SyncDoc {
  const prefs = usePreferencesStore.getState() as unknown as Record<string, unknown>
  const commentary = useCommentaryStore.getState()
  const history = useHistoryStore.getState()
  const preferences: SyncedPreferences = {
    remaInRashi: commentary.remaInRashi,
    workFor: usePreferencesStore.getState().workFor,
  }
  for (const key of PREFERENCE_KEYS) (preferences as Record<string, unknown>)[key] = prefs[key]
  return {
    version: SYNC_DOC_VERSION,
    history: {
      ...(history.lastLocation && { last: history.lastLocation }),
      recent: history.recentLocations,
    },
    bookmarks: Object.fromEntries(
      useBookmarksStore.getState().bookmarks.map((b) => [locationKey(b.location), b]),
    ),
    notes: Object.fromEntries(useNotesStore.getState().notes.map((n) => [n.id, n])),
    enabledWorks: commentary.enabledWorks,
    preferences,
  }
}

const newestFirst = (a: { createdAt: number }, b: { createdAt: number }) =>
  b.createdAt - a.createdAt

export function applyLocalDoc(doc: SyncDoc) {
  useHistoryStore.setState({
    lastLocation: doc.history.last ?? null,
    recentLocations: doc.history.recent,
  })
  useBookmarksStore.setState({ bookmarks: Object.values(doc.bookmarks).sort(newestFirst) })
  useNotesStore.setState({ notes: Object.values(doc.notes).sort(newestFirst) })

  // Only settings this app knows, with the type it stores them as, so a value
  // from a newer (or older) app can't break the reader.
  const current = usePreferencesStore.getState() as unknown as Record<string, unknown>
  const incoming = doc.preferences as Record<string, unknown>
  const patch = pickKnown(
    Object.fromEntries(PREFERENCE_KEYS.map((k) => [k, current[k]])),
    Object.fromEntries(
      PREFERENCE_KEYS.filter((k) => incoming[k] !== undefined).map((k) => [k, incoming[k]]),
    ),
  )
  if (incoming.workFor && typeof incoming.workFor === 'object' && !Array.isArray(incoming.workFor))
    patch.workFor = Object.fromEntries(
      Object.entries(incoming.workFor).filter(([, w]) => CHELEK_WORKS.includes(w as string)),
    )
  if (Object.keys(patch).length) usePreferencesStore.setState(patch)
  useCommentaryStore.setState({
    enabledWorks: doc.enabledWorks,
    ...(typeof incoming.remaInRashi === 'boolean' && { remaInRashi: incoming.remaInRashi }),
  })
}

/** Calls `listener` on any change to a synced store; returns an unsubscribe. */
export function subscribeLocal(listener: () => void): () => void {
  const unsubscribes = stores.map((store) => store.subscribe(listener))
  return () => unsubscribes.forEach((u) => u())
}
