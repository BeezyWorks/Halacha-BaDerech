import type { Bookmark } from '@/features/bookmarks/types'
import type { Note } from '@/features/notes/types'
import type { SyncDoc } from './merge'

/** A doc with only what a test cares about. */
export const makeDoc = (over: Partial<Omit<SyncDoc, 'version'>> = {}): SyncDoc => ({
  version: 1,
  history: over.history ?? { recent: [] },
  bookmarks: over.bookmarks ?? {},
  notes: over.notes ?? {},
  enabledWorks: over.enabledWorks ?? {},
  preferences: over.preferences ?? { nikud: true },
})

export const loc = (siman: number, seif = 1, sefer = 'oc') => ({ sefer, siman, seif })

export const bookmark = (siman: number, createdAt = 1, id = `b${siman}`): Bookmark => ({
  id,
  location: loc(siman),
  createdAt,
})

export const note = (id: string, text: string, updatedAt = 1): Note => ({
  id,
  location: loc(1),
  text,
  createdAt: 1,
  updatedAt,
})

/** A doc holding these bookmarks, keyed as the snapshot keys them. */
export const bookmarks = (...list: Bookmark[]) =>
  makeDoc({
    bookmarks: Object.fromEntries(
      list.map((b) => [`${b.location.sefer}/${b.location.siman}/${b.location.seif}`, b]),
    ),
  })
