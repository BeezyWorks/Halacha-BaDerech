import { ScrollStack, SemanticColor, Stack, Text, formatGematriya } from '@beezyworks/design'
import React, { useEffect, useMemo } from 'react'

import { Words, type WordStyle } from '../../reader/components/Words'
import { commentKey } from '../../reader/engine/segments'
import { useScrollRegistry } from '../../reader/hooks/useScrollRegistry'
import { workColor } from '../colors'
import type { Comment } from '../content/types'
import { worksById } from '../data/catalog'
import type { Typography } from '../reader/useTypography'
import { commentWords, mbWords } from '../words'
import type { Panel } from './panels'

/** The comment being read: tapped in the text (`text`) or in a panel (`panel`). `n` makes a repeat tap new. */
export interface Focus {
  key: string
  work: string
  seif: number
  from: 'text' | 'panel'
  n: number
}

export const workName = (work: string) => (work === 'mb' ? 'משנה ברורה' : (worksById[work]?.he ?? work))

interface PagePanelProps {
  sefer: string
  siman: number
  panel: Panel
  comments: Record<string, Comment[]>
  /** The seif at the text's reading line: the panel keeps it in view. */
  follow: number
  focus?: Focus
  onPressComment: (work: string, c: Comment) => void
  typography: Typography
}

/** One work's comment: "(א)", the dibur hamaschil in bold, the rest; washed while it is the one being read. */
const PanelComment = React.memo(function PanelComment({
  sefer,
  siman,
  work,
  comment: c,
  active,
  onPress,
  register,
  typography,
}: {
  sefer: string
  siman: number
  work: string
  comment: Comment
  active: boolean
  onPress: (work: string, c: Comment) => void
  register: (key: string, y: number) => void
  typography: Typography
}) {
  const color = workColor(work)
  const key = commentKey(work, c.seif, c.sk)
  const text: WordStyle = {
    content: true,
    secondary: true,
    rashiScript: typography.rashi,
    typeface: typography.rashi ? undefined : typography.commentaryTypeface,
  }
  const dh: WordStyle = { ...text, rashiScript: undefined, typeface: undefined, bold: true }
  const words = work === 'mb' ? mbWords('page', siman, c.sk) : commentWords('page', sefer, siman, work, c)
  const press = () => onPress(work, c)
  return (
    <Stack
      paddingHorizontal="xs"
      paddingVertical="xs"
      radius="sm"
      background={active ? color.tint : undefined}
      onLayout={(e) => register(`c:${key}`, e.nativeEvent.layout.y)}
    >
      <Text {...text} selectable={false} onPress={press}>
        {c.label ? (
          <Text content secondary bold color={color.text} onPress={press}>
            {`(${c.label}) `}
          </Text>
        ) : null}
        {c.dh ? (
          <Text {...dh} onPress={press}>
            <Words {...words} scope={`${words.scope}:dh`} text={c.dh} style={dh} onPress={press} />{' '}
          </Text>
        ) : null}
        <Words {...words} text={typography.strip(c.text)} style={text} onPress={press} />
      </Text>
    </Stack>
  )
})

/**
 * A panel of nosei keilim beside or under the text: its works' comments by
 * seif, scrolling on its own. It follows the seif being read, and scrolls to
 * a comment when its marker is tapped in the text.
 */
export const PagePanel = React.memo(function PagePanel({
  sefer,
  siman,
  panel,
  comments,
  follow,
  focus,
  onPressComment,
  typography,
}: PagePanelProps) {
  const { scrollRef, register, scrollToKeys } = useScrollRegistry()

  // Seif by seif, each work's comments on it in the panel's order.
  const seifim = useMemo(() => {
    const by = new Map<number, { work: string; comments: Comment[] }[]>()
    for (const work of panel.works) {
      const forSeif = new Map<number, Comment[]>()
      for (const c of comments[work] ?? []) forSeif.set(c.seif, [...(forSeif.get(c.seif) ?? []), c])
      for (const [seif, cs] of forSeif) by.set(seif, [...(by.get(seif) ?? []), { work, comments: cs }])
    }
    return [...by.entries()].sort((a, b) => a[0] - b[0])
  }, [panel.works, comments])

  const mine = focus && panel.works.includes(focus.work) ? focus : undefined

  // Keep the seif being read in view (or the comment being read, when it is in that seif).
  useEffect(() => {
    let target: number | undefined
    for (const [seif] of seifim) if (seif <= follow) target = seif
    if (target === undefined) return
    const keys = mine && mine.seif === target ? [`seif:${target}`, `c:${mine.key}`] : [`seif:${target}`]
    scrollToKeys(keys, 0, 8)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the reading seif moves
  }, [follow, seifim])

  // A marker tapped in the text: bring its comment up.
  useEffect(() => {
    if (mine?.from === 'text') scrollToKeys([`seif:${mine.seif}`, `c:${mine.key}`], 0, 8)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per tap
  }, [mine?.n])

  const several = panel.works.length > 1
  return (
    <Stack grow height={0} gap="xs">
      <Stack direction="rowReverse" wrap gap="sm" paddingHorizontal="sm" paddingTop="sm">
        {panel.works.map((w) => (
          <Text key={w} variant="label" bold color={workColor(w).text}>
            {workName(w)}
          </Text>
        ))}
      </Stack>
      <ScrollStack scrollRef={scrollRef} padding="sm" gap="sm">
        {seifim.map(([seif, groups]) => (
          <Stack key={seif} gap="xs" onLayout={(e) => register(`seif:${seif}`, e.nativeEvent.layout.y)}>
            <Text variant="caption" color={SemanticColor.TextSecondary}>
              {seif ? `סעיף ${formatGematriya(seif)}` : ''}
            </Text>
            {groups.map((g) => (
              <React.Fragment key={g.work}>
                {several ? (
                  <Text variant="caption" bold color={workColor(g.work).text}>
                    {worksById[g.work]?.abbr ?? (g.work === 'mb' ? 'מ״ב' : g.work)}
                  </Text>
                ) : null}
                {g.comments.map((c) => (
                  <PanelComment
                    key={`${g.work}/${c.sk}`}
                    sefer={sefer}
                    siman={siman}
                    work={g.work}
                    comment={c}
                    active={mine?.key === commentKey(g.work, c.seif, c.sk)}
                    onPress={onPressComment}
                    register={register}
                    typography={typography}
                  />
                ))}
              </React.Fragment>
            ))}
          </Stack>
        ))}
        <Stack height={160} />
      </ScrollStack>
    </Stack>
  )
})
