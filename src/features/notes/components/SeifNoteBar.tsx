import { NoteBar } from '@beezyworks/design'
import React, { useMemo } from 'react'

import type { SeifLocation } from '../../halacha/types'
import { seifNoteOf, useNotesStore } from '../store/notesStore'

/**
 * A seif's note in the DL `NoteBar` (as the mishna app and Mikros BaDerech):
 * "Add a note…", or the note, opening to an editor. Every keystroke is kept,
 * so paging or closing the sheet loses nothing. `floating` (default): over
 * the bottom of its parent, which leaves room for it.
 */
export function SeifNoteBar({ location, floating = true }: { location: SeifLocation; floating?: boolean }) {
  // Select the stable array and find the note locally: a derived selector loops forever.
  const notes = useNotesStore((s) => s.notes)
  const setSeifNote = useNotesStore((s) => s.setSeifNote)
  const note = useMemo(
    () => seifNoteOf(notes, location),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the location's fields, not its identity
    [notes, location.sefer, location.siman, location.seif],
  )
  const save = (text: string) => setSeifNote(location, text)
  return (
    <NoteBar
      floating={floating}
      note={note}
      noteKey={`${location.sefer}/${location.siman}/${location.seif}`}
      onSave={save}
      onDraftChange={save}
      onDelete={() => setSeifNote(location, '')}
    />
  )
}
