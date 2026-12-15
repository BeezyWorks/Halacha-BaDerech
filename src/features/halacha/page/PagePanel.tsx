import {
  Icon,
  type IconName,
  ScrollStack,
  SemanticColor,
  Stack,
  Text,
  Touchable,
  formatGematriya,
} from '@beezyworks/design'
import React, { useEffect, useMemo, useState } from 'react'

import { Words, type WordStyle } from '../../reader/components/Words'
import { commentKey } from '../../reader/engine/segments'
import { useScrollRegistry } from '../../reader/hooks/useScrollRegistry'
import { workColor } from '../colors'
import type { Comment } from '../content/types'
import { worksById } from '../data/catalog'
import type { Typography } from '../reader/useTypography'
import { commentWords, mbWords } from '../words'
import type { Panel } from './panels'

/**
 * The comments being read: tapped in the text (`text`; every work on that
 * dibur hamaschil) or in a panel (`panel`; that one). `n` makes a repeat tap new.
 */
export interface Focus {
  comments: { key: string; work: string }[]
  seif: number
  from: 'text' | 'panel'
  n: number
}

export const workName = (work: string) =>
  work === 'mb' ? 'משנה ברורה' : (worksById[work]?.he ?? work)
export const workAbbr = (work: string) => (work === 'mb' ? 'מ״ב' : (worksById[work]?.abbr ?? work))

/** Where a panel sits: it folds away to that edge, and opens again from it. */
export type PanelPlace = 'right' | 'left' | 'bottom'
export type PanelMode = 'normal' | 'max' | 'min'

const FOLD: Record<PanelPlace, { close: IconName; open: IconName }> = {
  right: { close: 'panel-right-close', open: 'panel-right-open' },
  left: { close: 'panel-left-close', open: 'panel-left-open' },
  bottom: { close: 'panel-bottom-close', open: 'panel-bottom-open' },
}

function PanelButton({
  icon,
  label,
  onPress,
}: {
  icon: IconName
  label: string
  onPress: () => void
}) {
  return (
    <Touchable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}>
      <Stack width={32} height={32} radius="full" align="center" justify="center">
        <Icon name={icon} size={16} color={SemanticColor.TextSecondary} />
      </Stack>
    </Touchable>
  )
}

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
  place: PanelPlace
  mode: PanelMode
  onMode: (mode: PanelMode) => void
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
  const words =
    work === 'mb' ? mbWords('page', siman, c.sk) : commentWords('page', sefer, siman, work, c)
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
            <Words
              {...words}
              scope={`${words.scope}:dh`}
              text={c.dh}
              style={dh}
              onPress={press}
            />{' '}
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
  place,
  mode,
  onMode,
}: PagePanelProps) {
  const { scrollRef, register, scrollToKeys } = useScrollRegistry()
  /**
   * Scrolls to the keys now, or as soon as they are laid out (on open, or
   * right after a tab switch, they are not yet), and once more after that,
   * for comments above still settling. Returns the cancel, for an effect.
   */
  const scrollWhenLaidOut = (keys: string[]) => {
    let tries = 0
    let hits = scrollToKeys(keys, 0, 8) ? 1 : 0
    const timer = setInterval(() => {
      tries++
      if (scrollToKeys(keys, 0, 8)) hits++
      if (hits >= 2 || tries > 20) clearInterval(timer)
    }, 150)
    return () => clearInterval(timer)
  }
  // The last panel can hold several works: one tab at a time.
  const [tab, setTab] = useState(panel.works[0])
  const work = panel.works.includes(tab) ? tab : panel.works[0]

  // The work's comments seif by seif.
  const seifim = useMemo(() => {
    const by = new Map<number, Comment[]>()
    for (const c of comments[work] ?? []) by.set(c.seif, [...(by.get(c.seif) ?? []), c])
    return [...by.entries()].sort((a, b) => a[0] - b[0])
  }, [work, comments])

  const hit = focus?.comments.find((c) => c.work === work)
  const mine = focus && hit ? { ...focus, key: hit.key } : undefined

  // A marker tapped in the text for a work on another tab: switch to it.
  useEffect(() => {
    if (focus?.from !== 'text' || hit) return
    const other = focus.comments.find((c) => panel.works.includes(c.work))
    if (other) setTab(other.work)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per tap
  }, [focus?.n])

  // Keep the seif being read in view (or the comment being read, when it is in that seif).
  useEffect(() => {
    let target: number | undefined
    for (const [seif] of seifim) if (seif <= follow) target = seif
    if (target === undefined) return
    return scrollWhenLaidOut(
      mine && mine.seif === target ? [`seif:${target}`, `c:${mine.key}`] : [`seif:${target}`],
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the reading seif moves
  }, [follow, seifim])

  // A marker tapped in the text (or ?sk= on open): bring its comment up.
  useEffect(() => {
    if (mine?.from !== 'text') return
    return scrollWhenLaidOut([`seif:${mine.seif}`, `c:${mine.key}`])
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per tap
  }, [mine?.n, work])

  const fold = FOLD[place]
  if (mode === 'min') {
    // Folded away: a strip with the work's name that opens it again.
    return (
      <Touchable
        accessibilityRole="button"
        accessibilityLabel={`Show ${workName(work)}`}
        onPress={() => onMode('normal')}
      >
        <Stack
          direction={place === 'bottom' ? 'rowReverse' : 'column'}
          align="center"
          gap="xs"
          padding="sm"
          minHeight={place === 'bottom' ? 44 : undefined}
        >
          <Icon name={fold.open} size={16} color={SemanticColor.TextSecondary} />
          {panel.works.map((w) => (
            <Text key={w} variant="label" bold color={workColor(w).text}>
              {workAbbr(w)}
            </Text>
          ))}
        </Stack>
      </Touchable>
    )
  }

  return (
    <Stack grow height={0} gap="xs">
      <Stack direction="rowReverse" align="center" gap="sm" paddingHorizontal="sm" paddingTop="xs">
        <Stack grow width={0} direction="rowReverse" wrap gap="md">
          {panel.works.map((w) =>
            panel.works.length > 1 ? (
              <Touchable
                key={w}
                accessibilityRole="button"
                accessibilityState={{ selected: w === work }}
                onPress={() => setTab(w)}
              >
                <Text
                  variant="label"
                  bold={w === work}
                  color={w === work ? workColor(w).text : SemanticColor.TextSecondary}
                >
                  {workAbbr(w)}
                </Text>
              </Touchable>
            ) : (
              <Text key={w} variant="label" bold color={workColor(w).text}>
                {workName(w)}
              </Text>
            ),
          )}
        </Stack>
        {mode === 'max' ? (
          <PanelButton icon="minimize" label="Restore the panel" onPress={() => onMode('normal')} />
        ) : (
          <>
            <PanelButton icon="maximize" label="Maximize the panel" onPress={() => onMode('max')} />
            <PanelButton
              icon={fold.close}
              label="Minimize the panel"
              onPress={() => onMode('min')}
            />
          </>
        )}
      </Stack>
      <ScrollStack scrollRef={scrollRef} padding="sm" gap="sm">
        {seifim.map(([seif, list]) => (
          <Stack
            key={seif}
            gap="xs"
            onLayout={(e) => register(`seif:${seif}`, e.nativeEvent.layout.y)}
          >
            <Text variant="caption" color={SemanticColor.TextSecondary}>
              {seif ? `סעיף ${formatGematriya(seif)}` : ''}
            </Text>
            {list.map((c) => (
              <PanelComment
                key={c.sk}
                sefer={sefer}
                siman={siman}
                work={work}
                comment={c}
                active={mine?.key === commentKey(work, c.seif, c.sk)}
                onPress={onPressComment}
                register={register}
                typography={typography}
              />
            ))}
          </Stack>
        ))}
        <Stack height={160} />
      </ScrollStack>
    </Stack>
  )
})
