import { IconButton, SemanticColor, Stack, formatGematriya } from '@beezyworks/design'
import React from 'react'

import { glassIcon } from '@/components/GlassPill'
import { useSheet } from '../../sheet/SheetRoot'
import { type SeifLocation, sameLocation } from '../../halacha/types'
import { useNotesStore } from '../store/notesStore'
import { SeifNoteBar } from './SeifNoteBar'

/**
 * Opens the notes on one seif in the sheet (a side panel on wide screens):
 * the seif's note bar, as in the phone's seif viewer. Tinted while the seif has a note.
 * `glass`: sized and tinted for a `GlassPill`. `onPress`: open the note some
 * other way (the seif viewer opens its own note bar).
 */
export function NotesButton({
  location,
  glass,
  onPress,
}: {
  location: SeifLocation
  glass?: boolean
  onPress?: () => void
}) {
  const sheet = useSheet()
  // A boolean is stable between renders, so it can be selected directly.
  const hasNotes = useNotesStore((s) => s.notes.some((n) => sameLocation(n.location, location)))
  return (
    <IconButton
      {...(glass ? glassIcon : null)}
      name="note"
      color={
        hasNotes
          ? SemanticColor.AccentPrimary
          : glass
            ? SemanticColor.TextAccent
            : SemanticColor.TextSecondary
      }
      accessibilityLabel={hasNotes ? 'Notes on this seif' : 'Add a note on this seif'}
      onPress={
        onPress ??
        (() =>
          sheet.show({
            title: `הערות · סימן ${formatGematriya(location.siman)} סעיף ${formatGematriya(location.seif)}`,
            content: (
              <Stack padding="md">
                <SeifNoteBar floating={false} location={location} />
              </Stack>
            ),
          }))
      }
    />
  )
}
