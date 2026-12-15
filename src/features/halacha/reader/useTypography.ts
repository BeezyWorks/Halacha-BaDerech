import type { Typeface } from '@beezyworks/design'
import { useMemo } from 'react'

import { useCommentaryStore } from '../../settings/store/commentaryStore'
import { usePreferencesStore } from '../../settings/store/preferencesStore'

/** How the reader sets its text, from the appearance settings. */
export interface Typography {
  /** The Rema and the nosei keilim in ktav Rashi. */
  rashi: boolean
  commentaryTypeface: Typeface
  nikud: boolean
  /** Drops nikud from a string when it is off. */
  strip: (text: string) => string
}

const NIKUD = /[֑-ׇ]/g
const keep = (text: string) => text
const drop = (text: string) => text.replace(NIKUD, '')

export function useTypography(): Typography {
  const rashi = useCommentaryStore((s) => s.remaInRashi)
  const commentaryTypeface = usePreferencesStore((s) => s.commentaryTypeface)
  const nikud = usePreferencesStore((s) => s.nikud)
  return useMemo(
    () => ({
      rashi,
      commentaryTypeface,
      nikud,
      strip: nikud ? keep : drop,
    }),
    [rashi, commentaryTypeface, nikud],
  )
}
