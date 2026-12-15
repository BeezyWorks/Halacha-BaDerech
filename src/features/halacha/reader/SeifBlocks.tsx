import { SemanticColor, Stack, formatGematriya } from '@beezyworks/design'
import React, { useMemo } from 'react'

import { UnitText } from '../../reader/components/UnitText'
import type { CommentGroup } from '../../reader/engine/types'
import type { Comment, Unit } from '../content/types'
import { seifRuns, withoutNikud } from '../runs'
import { seifWords } from '../words'
import { EnglishText } from './EnglishText'
import { Marginalia } from './Marginalia'
import type { Typography } from './useTypography'

/** What every seif block shares. */
export interface BlockProps {
  sefer: string
  siman: number
  groups: CommentGroup<Comment>[]
  /** Opens the seif viewer at the seif: its letter, its summary, or (`keys`) a dibur hamaschil in it. */
  onOpenSeif: (seif: number, keys?: string[]) => void
  english: boolean
  marked: boolean
  selected: boolean
  typography: Typography
  register: (key: string, y: number) => void
}

/** The hairline over a seif, and its padding. */
function SeifFrame({
  n,
  selected,
  register,
  children,
}: {
  n: number
  selected: boolean
  register: BlockProps['register']
  children: React.ReactNode
}) {
  return (
    <Stack
      gap="sm"
      paddingVertical="md"
      paddingHorizontal="xs"
      borderTopWidth="hairline"
      borderColor={SemanticColor.BorderDefault}
      background={selected ? SemanticColor.AccentTint : undefined}
      onLayout={(e) => register(`seif:${n}`, e.nativeEvent.layout.y)}
    >
      {children}
    </Stack>
  )
}

const ENGLISH_RULE = SemanticColor.AccentPrimary

/** A seif of the Shulchan Aruch, Kitzur or Aruch HaShulchan: its text, then its English and nosei keilim. */
export const SeifBlock = React.memo(function SeifBlock({
  sefer,
  siman,
  unit,
  enabled,
  comments,
  groups,
  onOpenSeif,
  english,
  marked,
  selected,
  typography,
  register,
}: BlockProps & {
  unit: Unit
  enabled: ReadonlySet<string>
  comments: ReadonlyMap<string, Comment>
}) {
  const runs = useMemo(() => {
    const r = seifRuns(unit, enabled, comments)
    return typography.nikud ? r : withoutNikud(r)
  }, [unit, enabled, comments, typography])
  return (
    <SeifFrame n={unit.n} selected={selected} register={register}>
      <UnitText
        runs={runs}
        label={`${marked ? '• ' : ''}${formatGematriya(unit.n)}`}
        hagahInRashi={typography.rashi}
        hagahTypeface={typography.commentaryTypeface}
        onPressLabel={() => onOpenSeif(unit.n)}
        onPressSpan={(span) => onOpenSeif(unit.n, [span.key])}
        onPressSpans={(spans) =>
          onOpenSeif(
            unit.n,
            spans.map((sp) => sp.key),
          )
        }
        words={seifWords('reader', sefer, siman, unit.n)}
      />
      {english && unit.en ? <EnglishText text={unit.en} rule={ENGLISH_RULE} /> : null}
      <Marginalia groups={groups} onOpen={() => onOpenSeif(unit.n)} />
    </SeifFrame>
  )
})
