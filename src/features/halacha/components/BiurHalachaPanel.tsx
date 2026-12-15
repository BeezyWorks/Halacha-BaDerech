import { Stack, formatGematriya } from '@beezyworks/design'
import React, { useMemo } from 'react'

import { CommentaryPanel } from '../../reader/components/CommentaryPanel'
import { groupComments } from '../../reader/engine/commentary'
import { workColor, WORK_ORDER } from '../colors'
import type { SimanBundle } from '../content/types'
import { worksById } from '../data/catalog'
import { commentWords, mbWords } from '../words'
import { MishnaBeruraSeifKatan } from './MishnaBeruraSeifKatan'

interface BiurHalachaPanelProps {
  bundle: SimanBundle
  /** The Shulchan Aruch seif whose Biur Halacha to show. */
  seif: number
  /** The seif katan that was tapped; pinned on top. Defaults to the seif's own text. */
  sk?: number
  /** Room under the last comment for the floating note bar. */
  bottomInset?: number
}

const ENABLED = new Set(['biurHalacha'])
const nameOf = (work: string) => worksById[work]?.he ?? work

/** The Mishna Berura's page of the seif viewer: what was tapped pinned on top, then the seif's Biur Halacha. */
export function BiurHalachaPanel({ bundle, seif, sk, bottomInset }: BiurHalachaPanelProps) {
  const groups = useMemo(
    () => groupComments(bundle.commentary, seif, WORK_ORDER, ENABLED, workColor),
    [bundle.commentary, seif],
  )
  const pinned = useMemo(() => {
    const seifim = bundle.seifim.filter((u) => u.saSeif === seif)
    return sk ? seifim.filter((u) => u.n === sk) : seifim
  }, [bundle.seifim, seif, sk])

  return (
    <CommentaryPanel
      groups={groups}
      nameOf={nameOf}
      bottomInset={bottomInset}
      emptyText="אין ביאור הלכה על סעיף זה"
      wordsFor={(work, c) => commentWords('sheet', bundle.sefer, bundle.siman, work, c)}
      renderTop={() => (
        <Stack paddingHorizontal="md" paddingVertical="sm" gap="sm">
          {pinned.map((u) => (
            <MishnaBeruraSeifKatan
              key={u.n}
              unit={u}
              label={formatGematriya(u.n)}
              words={mbWords(`sheet:${seif}`, bundle.siman, u.n)}
            />
          ))}
        </Stack>
      )}
    />
  )
}
