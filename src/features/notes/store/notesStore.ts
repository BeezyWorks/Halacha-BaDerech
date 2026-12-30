import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { zustandStorage } from '@/lib/storage/zustandStorage'
import { generateId } from '@/lib/utils/ids'
import { type SeifLocation, sameLocation } from '../../halacha/types'
import type { Note } from '../types'

interface NotesState {
  notes: Note[]
  addNote: (location: SeifLocation, text: string) => string
  updateNote: (id: string, text: string) => void
  removeNote: (id: string) => void
  /** Puts a deleted note back where it was (undo). */
  restoreNote: (note: Note) => void
  /** The seif's note (see `seifNoteOf`) set to `text`: written, edited, or removed when empty. */
  setSeifNote: (location: SeifLocation, text: string) => void
}

/**
 * A seif's note, as the note bar shows and edits it: the most recently
 * edited one there (older versions of the app could write several).
 */
export function seifNoteOf(notes: Note[], location: SeifLocation): Note | undefined {
  let found: Note | undefined
  for (const n of notes)
    if (sameLocation(n.location, location) && (!found || n.updatedAt > found.updatedAt)) found = n
  return found
}

/**
 * Same shape as the mishna app's notes store. Never select a filtered
 * array (`s.notes.filter(...)`) — a new reference per render makes
 * `useSyncExternalStore` loop forever. Select `s.notes` and filter in a
 * `useMemo` (see `SeifNoteBar`).
 */
export const useNotesStore = create<NotesState>()(
  persist(
    (set) => ({
      notes: [],

      addNote: (location, text) => {
        const id = generateId()
        const now = Date.now()
        set((s) => ({
          notes: [{ id, location, text, createdAt: now, updatedAt: now }, ...s.notes],
        }))
        return id
      },

      updateNote: (id, text) =>
        set((s) => ({
          notes: s.notes.map((n) => (n.id === id ? { ...n, text, updatedAt: Date.now() } : n)),
        })),

      removeNote: (id) => set((s) => ({ notes: s.notes.filter((n) => n.id !== id) })),

      restoreNote: (note) =>
        set((s) =>
          s.notes.some((n) => n.id === note.id)
            ? s
            : { notes: [...s.notes, note].sort((a, b) => b.createdAt - a.createdAt) },
        ),

      setSeifNote: (location, text) =>
        set((s) => {
          const note = seifNoteOf(s.notes, location)
          const trimmed = text.trim()
          if (!trimmed) return note ? { notes: s.notes.filter((n) => n.id !== note.id) } : s
          const now = Date.now()
          if (note)
            return {
              notes: s.notes.map((n) =>
                n.id === note.id ? { ...n, text: trimmed, updatedAt: now } : n,
              ),
            }
          return {
            notes: [
              { id: generateId(), location, text: trimmed, createdAt: now, updatedAt: now },
              ...s.notes,
            ],
          }
        }),
    }),
    { name: 'halacha-notes', storage: zustandStorage },
  ),
)
