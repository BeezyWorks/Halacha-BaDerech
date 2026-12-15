import React, { useCallback } from 'react'

import { useSheet } from '../../sheet/SheetRoot'
import type { SimanBundle } from '../content/types'
import { SeifViewer, SeifViewerActions, SeifViewerTitle } from '../viewer/SeifViewer'
import { type SeifFocus, useSeifViewerStore } from '../viewer/seifViewerStore'

/**
 * Opens the seif viewer in the root sheet at a seif (and what was tapped in
 * it), paging between `seifim`. `selected` is the seif it shows, marked in
 * the reader; on closing, `onClosed` gets the seif it was left on.
 */
export function useSeifSelection(
  bundle: SimanBundle | undefined,
  seifim: number[],
  onClosed?: (seif: number) => void,
) {
  const sheet = useSheet()
  const selected = useSeifViewerStore((s) =>
    s.bundle && s.bundle === bundle ? (s.seifim[s.index] ?? null) : null,
  )

  const open = useCallback(
    (focus: SeifFocus) => {
      if (!bundle) return
      useSeifViewerStore.getState().open(bundle, seifim, focus)
      sheet.show({
        titleNode: <SeifViewerTitle />,
        headerRight: <SeifViewerActions />,
        content: <SeifViewer />,
        scroll: false,
        onClosed: () => {
          const { seifim: pages, index } = useSeifViewerStore.getState()
          const seif = pages[index]
          useSeifViewerStore.getState().close()
          if (seif !== undefined) onClosed?.(seif)
        },
      })
    },
    [bundle, seifim, sheet, onClosed],
  )

  return { selected, open }
}
