import { Stack } from '@beezyworks/design'
import React, { useCallback, useMemo } from 'react'

import { CommentaryPanel, type PanelWork } from '../../reader/components/CommentaryPanel'
import { UnitText } from '../../reader/components/UnitText'
import { groupComments, worksWithComments } from '../../reader/engine/commentary'
import { useCommentaryStore } from '../../settings/store/commentaryStore'
import { workColor, WORK_ORDER } from '../colors'
import type { Comment, SimanBundle } from '../content/types'
import { worksById } from '../data/catalog'
import { useWorkSettings } from '../hooks/useWorkSettings'
import { seifRuns } from '../runs'
import { commentWords, seifWords } from '../words'

interface SeifPanelProps {
  bundle: SimanBundle
  seif: number
  /** The `commentKey`s of what was tapped in the reader: washed, the first scrolled to. */
  focus?: string[]
  /** Room under the last comment for the floating note bar. */
  bottomInset?: number
}

const nameOf = (work: string) => worksById[work]?.he ?? work

/**
 * A seif of the Shulchan Aruch or Kitzur, a page of the seif viewer: the seif
 * pinned on top, then each enabled work's comments in catalog order. Tapping
 * a dibur hamaschil in the seif goes to every work on it, as on the tablet
 * page. The bookmark and the note are the viewer's.
 */
export function SeifPanel({ bundle, seif, focus, bottomInset }: SeifPanelProps) {
  const { sefer, siman } = bundle
  const unit = bundle.seifim.find((u) => u.n === seif)
  const { enabled, comments, remaInRashi } = useWorkSettings(bundle)
  const toggleWork = useCommentaryStore((s) => s.toggleWork)

  const runs = useMemo(
    () => (unit ? seifRuns(unit, enabled, comments) : []),
    [unit, enabled, comments],
  )
  const groups = useMemo(
    () => groupComments(bundle.commentary, seif, WORK_ORDER, enabled, workColor),
    [bundle.commentary, seif, enabled],
  )
  const works = useMemo<PanelWork[]>(
    () =>
      worksWithComments(bundle.commentary, seif, WORK_ORDER).map((id) => ({
        id,
        name: nameOf(id),
        color: workColor(id),
        enabled: enabled.has(id),
      })),
    [bundle.commentary, seif, enabled],
  )
  const onToggle = useCallback((work: string) => toggleWork(sefer, work), [toggleWork, sefer])
  const wordsFor = useCallback(
    (work: string, c: Comment) => commentWords('sheet', sefer, siman, work, c),
    [sefer, siman],
  )

  return (
    <CommentaryPanel
      initialFocus={focus}
      groups={groups}
      nameOf={nameOf}
      works={works}
      onToggleWork={onToggle}
      wordsFor={wordsFor}
      bottomInset={bottomInset}
      emptyText={
        works.length === 0
          ? sefer === 'kitzur'
            ? undefined
            : 'אין מפרשים על סעיף זה'
          : 'לא נבחרו מפרשים לסעיף זה — אפשר לבחור למעלה'
      }
      renderTop={(focusComments, focused) => (
        <Stack paddingHorizontal="md" paddingVertical="sm">
          <UnitText
            runs={runs}
            hagahInRashi={remaInRashi}
            onPressSpan={(span) => focusComments([span.key])}
            onPressSpans={(spans) => focusComments(spans.map((sp) => sp.key))}
            activeKeys={focused}
            words={seifWords('sheet', sefer, siman, seif)}
          />
        </Stack>
      )}
    />
  )
}
