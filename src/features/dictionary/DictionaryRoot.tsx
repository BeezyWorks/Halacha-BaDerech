import { Stack } from '@beezyworks/design'
import { DictionaryProvider, type ContentSource, type OpenSheet } from '@beezyworks/dictionary'
import React, { useCallback } from 'react'

import { useReportDefinition } from '../feedback/definitionReport'
import { useSheet } from '../sheet/SheetRoot'

/**
 * The shared dictionary's data source. Online only for now: the halacha texts
 * are unpointed, and the shared lexicon is keyed by pointed forms, so every
 * word goes straight to Sefaria's live dictionaries (Klein, BDB, Jastrow).
 * The card says "no translation found (or you're offline)" when it can't
 * reach them.
 */
const content: ContentSource = {
  getChapterWords: async () => null,
  getLexiconShard: async () => null,
  getOnkelosLexicon: async () => null,
}

/**
 * Mounts the shared long-press dictionary (`@beezyworks/dictionary`, as in
 * Mikros BaDerech and the mishna app) around the app and its sheets: a
 * long-pressed word opens a small translation card over whatever is showing
 * (the reader or a seif's sheet), and "More" swaps it for the full entry, full
 * screen. Both use `SheetRoot`'s overlay, so the sheet underneath stays open.
 */
export function DictionaryRoot({ children }: { children: React.ReactNode }) {
  const sheet = useSheet()
  const openSheet = useCallback<OpenSheet>(
    (node, { title, fullScreen, card, onClosed } = {}) =>
      sheet.showOverlay({
        title,
        fullScreen: fullScreen && !card,
        // The card is bare content; the full entry brings its own scroll and padding.
        content: card ? (
          <Stack paddingHorizontal="lg" paddingTop="md">
            {node}
          </Stack>
        ) : (
          node
        ),
        onClosed,
      }),
    [sheet],
  )
  // The card's report button, as in Siddur: the word, where it is and what the card showed.
  const { onReport, label } = useReportDefinition()
  return (
    <DictionaryProvider
      content={content}
      openSheet={openSheet}
      onReport={onReport}
      reportLabel={label}
    >
      {children}
    </DictionaryProvider>
  )
}
