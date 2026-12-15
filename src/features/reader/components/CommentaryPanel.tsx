import { ScrollStack, SemanticColor, SplitPane, Stack, Text, Touchable } from '@beezyworks/design'
import React, { useCallback, useEffect, useRef, useState } from 'react'

import { usePreferencesStore } from '../../settings/store/preferencesStore'
import { useScrollRegistry } from '../hooks/useScrollRegistry'
import type { CommentGroup, ReaderComment, WorkColor } from '../engine/types'
import { Words, type WordsTarget, type WordStyle } from './Words'

export interface PanelWork {
  id: string
  name: string
  color: WorkColor
  enabled: boolean
}

interface CommentaryPanelProps {
  /**
   * The pinned text. Call `focus(keys)` with the comments on what was tapped
   * (their `commentKey`s; several works can share a dibur hamaschil): they
   * are washed, the first scrolled to. `focused` is what is washed now.
   */
  renderTop: (focus: (keys: string[]) => void, focused: readonly string[]) => React.ReactNode
  groups: CommentGroup[]
  nameOf: (work: string) => string
  /** Comments to scroll to and wash when the panel opens. */
  initialFocus?: string[]
  /** Works with comments here, to switch on or off. */
  works?: PanelWork[]
  onToggleWork?: (work: string) => void
  /** Shown when no commentary is visible. */
  emptyText?: string
  /** Room under the last comment, for a bar floating over the panel's bottom (the note). */
  bottomInset?: number
  /** Makes each comment's words long-pressable for the dictionary. */
  wordsFor?: (work: string, comment: ReaderComment) => WordsTarget
}

const COMMENT_STYLE: WordStyle = { content: true, secondary: true }

const NO_KEYS: string[] = []

/**
 * The commentary panel: the unit's text pinned on top (resizable, like the
 * pasuk panel), then each work's comments under a heading in the work's
 * color. Tapping the text washes the comments on it until the next tap; when
 * several works speak on it, a row of them under the divider jumps between
 * them. Tapping a comment washes it and the words it quotes in the text. One engine for any app: it only knows groups of comments.
 */
export function CommentaryPanel({
  renderTop,
  groups,
  nameOf,
  initialFocus,
  works,
  onToggleWork,
  emptyText,
  bottomInset,
  wordsFor,
}: CommentaryPanelProps) {
  const paneRatio = usePreferencesStore((s) => s.seifPaneRatio)
  const setPaneRatio = usePreferencesStore((s) => s.setSeifPaneRatio)
  const { scrollRef, register, scrollToKeys } = useScrollRegistry()
  const [focused, setFocused] = useState<string[]>(initialFocus ?? NO_KEYS)

  const scrollTo = useCallback(
    (key: string) => {
      // Layouts of a freshly opened page settle a moment after mount: retry, then once more.
      const keys = [`group:${key.split('/')[0]}`, key]
      let tries = 0
      let hits = scrollToKeys(keys) ? 1 : 0
      const timer = setInterval(() => {
        tries++
        if (scrollToKeys(keys)) hits++
        if (hits >= 2 || tries > 12) clearInterval(timer)
      }, 150)
      return () => clearInterval(timer)
    },
    [scrollToKeys],
  )
  const cancel = useRef<() => void>(undefined)
  const focus = useCallback(
    (keys: string[]) => {
      setFocused(keys)
      cancel.current?.()
      cancel.current = keys[0] ? scrollTo(keys[0]) : undefined
    },
    [scrollTo],
  )
  const jump = useCallback(
    (key: string) => {
      cancel.current?.()
      cancel.current = scrollTo(key)
    },
    [scrollTo],
  )

  useEffect(() => {
    if (initialFocus?.[0]) cancel.current = scrollTo(initialFocus[0])
    return () => cancel.current?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on open
  }, [])

  // A comment tapped in the list: wash it, and the words it quotes in the pinned text. Within a
  // shared dibur hamaschil the others stay washed, so its row of works stays.
  const select = useCallback(
    (key: string) => setFocused((keys) => (keys.includes(key) ? keys : [key])),
    [],
  )

  // A shared dibur hamaschil: its works, to jump between.
  const shared = focused.length > 1 ? focused : NO_KEYS

  return (
    <Stack fill>
      <SplitPane ratio={paneRatio} onRatioChange={setPaneRatio} top={renderTop(focus, focused)}>
        {shared.length ? (
          <Stack
            direction="rowReverse"
            wrap
            align="center"
            gap="sm"
            paddingHorizontal="md"
            paddingVertical="sm"
            borderBottomWidth="hairline"
            borderColor={SemanticColor.BorderDefault}
          >
            {shared.map((key) => {
              const work = key.split('/')[0]
              const color = groups.find((g) => g.work === work)?.color
              return (
                <Touchable
                  key={key}
                  accessibilityRole="button"
                  accessibilityLabel={`Go to ${nameOf(work)}`}
                  onPress={() => jump(key)}
                >
                  <Stack
                    paddingHorizontal="md"
                    paddingVertical="xs"
                    radius="full"
                    background={color?.tint}
                  >
                    <Text variant="label" bold color={color?.text}>
                      {nameOf(work)}
                    </Text>
                  </Stack>
                </Touchable>
              )
            })}
          </Stack>
        ) : null}
        <ScrollStack scrollRef={scrollRef} grow padding="md" gap="lg">
          {works && works.length > 0 && onToggleWork ? (
            <Stack direction="rowReverse" wrap gap="sm">
              {works.map((work) => (
                <Touchable
                  key={work.id}
                  onPress={() => onToggleWork(work.id)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: work.enabled }}
                >
                  <Stack
                    paddingHorizontal="md"
                    paddingVertical="xs"
                    radius="full"
                    borderWidth={1}
                    borderColor={work.enabled ? work.color.text : SemanticColor.BorderDefault}
                    background={work.enabled ? work.color.tint : SemanticColor.SurfaceCard}
                  >
                    <Text
                      variant="label"
                      color={work.enabled ? work.color.text : SemanticColor.TextSecondary}
                    >
                      {work.name}
                    </Text>
                  </Stack>
                </Touchable>
              ))}
            </Stack>
          ) : null}

          {groups.map((group) => (
            <Stack
              key={group.work}
              gap="sm"
              onLayout={(e) => register(`group:${group.work}`, e.nativeEvent.layout.y)}
            >
              <Text variant="itemHeader" color={group.color.text} align="right">
                {nameOf(group.work)}
              </Text>
              {group.comments.map((c: ReaderComment) => {
                const key = `${group.work}/${c.seif}/${c.sk}`
                const words = wordsFor?.(group.work, c)
                const press = () => select(key)
                return (
                  <Stack
                    key={key}
                    padding="xs"
                    radius="sm"
                    background={focused.includes(key) ? group.color.tint : undefined}
                    onLayout={(e) => register(key, e.nativeEvent.layout.y)}
                  >
                    <Text content secondary onPress={press}>
                      <Text content secondary bold color={group.color.text} onPress={press}>
                        {`${c.label} `}
                      </Text>
                      {c.dh ? (
                        <Text content secondary bold color={group.color.text} onPress={press}>
                          {`${c.dh} `}
                        </Text>
                      ) : null}
                      {words ? (
                        <Words {...words} text={c.text} style={COMMENT_STYLE} onPress={press} />
                      ) : (
                        c.text
                      )}
                    </Text>
                  </Stack>
                )
              })}
            </Stack>
          ))}

          {groups.length === 0 && emptyText ? (
            <Text variant="detail" align="right">
              {emptyText}
            </Text>
          ) : null}

          {bottomInset ? <Stack height={bottomInset} /> : null}
        </ScrollStack>
      </SplitPane>
    </Stack>
  )
}
