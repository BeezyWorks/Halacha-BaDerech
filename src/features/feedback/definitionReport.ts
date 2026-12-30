import { setActiveWord, type WordReport } from '@beezyworks/dictionary'
import { useCallback } from 'react'

import { useReportIssue } from './useReportIssue'

/** The server keeps 16 KB of context; the settings take a few, so a card with many dictionary
 * entries gives up its extras (live, then analyses) first. */
const SHOWN_BUDGET = 9000

export const shownForReport = (shown: WordReport['shown']) => {
  const fits = (s: object) => JSON.stringify(s).length <= SHOWN_BUDGET
  if (fits(shown)) return shown
  const withoutLive = { ...shown, live: undefined }
  if (fits(withoutLive)) return withoutLive
  return { ...withoutLive, analyses: undefined }
}

/** "Report an issue" on the word card, as in Siddur: sent with the word, where it is, and exactly
 * what the card showed, so a bad gloss can be traced to its source. */
export function useReportDefinition() {
  const openReport = useReportIssue()
  const onReport = useCallback(
    ({ request, shown }: WordReport) => {
      // The form replaces the card without closing it, so the word is let go here.
      setActiveWord(null)
      openReport({
        kinds: ['other', 'text', 'definition'],
        summary: request.text,
        where: {
          word: request.text,
          source: request.source,
          place: request.whereLabel ?? null,
          ref: request.ref ?? null,
          index: request.index,
          wordKey: request.wordKey,
          shown: shownForReport(shown),
        },
      })
    },
    [openReport],
  )
  return { onReport, label: 'Report an issue' }
}
