import { useMemo } from 'react'

import { useBookmarksStore } from '../../bookmarks/store/bookmarksStore'
import { useNotesStore } from '../../notes/store/notesStore'
import type { SimanBundle } from '../content/types'

/** The seifim of this siman that have a bookmark or a note. */
export function useMarkedSeifim(bundle: SimanBundle): ReadonlySet<number> {
  const bookmarks = useBookmarksStore((s) => s.bookmarks)
  const notes = useNotesStore((s) => s.notes)
  return useMemo(() => {
    const set = new Set<number>()
    for (const x of [...bookmarks, ...notes]) {
      if (x.location.sefer === bundle.sefer && x.location.siman === bundle.siman) {
        set.add(x.location.seif)
      }
    }
    return set
  }, [bookmarks, notes, bundle.sefer, bundle.siman])
}
