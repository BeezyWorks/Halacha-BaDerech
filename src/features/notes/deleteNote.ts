import { showToast } from '../toast/toastStore'
import { useNotesStore } from './store/notesStore'
import type { Note } from './types'

/** Deletes a note, with a few seconds to take it back. */
export function deleteNote(note: Note) {
  const { removeNote, restoreNote } = useNotesStore.getState()
  removeNote(note.id)
  showToast({ message: 'Note deleted', actionLabel: 'Undo', onAction: () => restoreNote(note) })
}
