import { SemanticColor, Stack, formatGematriya } from '@beezyworks/design'
import React, { useMemo } from 'react'

import { UnitText } from '../../reader/components/UnitText'
import type { CommentGroup } from '../../reader/engine/types'
import { MishnaBeruraSeifKatan } from '../components/MishnaBeruraSeifKatan'
import type { Comment, Unit } from '../content/types'
import { mbBaseRuns, seifRuns, withoutNikud } from '../runs'
import { mbWords, seifWords } from '../words'
import { EnglishText } from './EnglishText'
import { Marginalia } from './Marginalia'
import type { Typography } from './useTypography'

/** What every seif block shares. */
export interface BlockProps {
  sefer: string
  siman: number
  groups: CommentGroup<Comment>[]
  marginaliaOpen: boolean
  onToggleMarginalia: (seif: number) => void
  /** Tapping the seif's letter: its actions. */
  onOpenSeif: (seif: number) => void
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
  marginaliaOpen,
  onToggleMarginalia,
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
    const r = seifRuns(unit, enabled, comments, typography.neutral)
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
        onPressSpan={() => !marginaliaOpen && onToggleMarginalia(unit.n)}
        words={seifWords('reader', sefer, siman, unit.n)}
      />
      {english && unit.en ? <EnglishText text={unit.en} rule={ENGLISH_RULE} /> : null}
      <Marginalia
        sefer={sefer}
        siman={siman}
        groups={groups}
        open={marginaliaOpen}
        onToggle={() => onToggleMarginalia(unit.n)}
        typography={typography}
      />
    </SeifFrame>
  )
})

/**
 * A seif of Orach Chaim in the Mishna Berura: the seif itself, quiet, with the
 * words the MB explains highlighted (tap one to reach its seif katan), then the
 * seifim katanim as the main text, then the Biur Halacha on the seif.
 */
export const MbSeifBlock = React.memo(function MbSeifBlock({
  sefer,
  siman,
  base,
  seifimKatanim,
  groups,
  marginaliaOpen,
  onToggleMarginalia,
  onOpenSeif,
  onPressSk,
  english,
  marked,
  selected,
  typography,
  register,
}: BlockProps & {
  base: Unit
  seifimKatanim: Unit[]
  onPressSk: (seif: number, sk: number) => void
}) {
  const runs = useMemo(() => mbBaseRuns(base, seifimKatanim), [base, seifimKatanim])
  return (
    <SeifFrame n={base.n} selected={selected} register={register}>
      <UnitText
        muted={seifimKatanim.length > 0}
        runs={runs}
        label={`${marked ? '• ' : ''}${formatGematriya(base.n)}`}
        hagahInRashi={typography.rashi}
        hagahTypeface={typography.commentaryTypeface}
        onPressLabel={() => onOpenSeif(base.n)}
        onPressSpan={(span) => onPressSk(base.n, span.sk)}
        words={seifWords('reader', 'oc', siman, base.n)}
      />
      {seifimKatanim.map((sk) => (
        <Stack key={sk.n} gap="xs" onLayout={(e) => register(`sk:${sk.n}`, e.nativeEvent.layout.y)}>
          <MishnaBeruraSeifKatan
            unit={sk}
            label={sk.n ? formatGematriya(sk.n) : ''}
            words={mbWords(`reader:${base.n}`, siman, sk.n)}
          />
          {english && sk.en ? <EnglishText text={sk.en} rule={ENGLISH_RULE} /> : null}
        </Stack>
      ))}
      <Marginalia
        sefer={sefer}
        siman={siman}
        groups={groups}
        open={marginaliaOpen}
        onToggle={() => onToggleMarginalia(base.n)}
        typography={typography}
      />
    </SeifFrame>
  )
})
