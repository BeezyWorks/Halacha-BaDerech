import { Icon, SemanticColor, Stack, Text, Touchable } from '@beezyworks/design'
import React from 'react'

import { Words, type WordStyle } from '../../reader/components/Words'
import type { CommentGroup } from '../../reader/engine/types'
import type { Comment } from '../content/types'
import { worksById } from '../data/catalog'
import { commentWords } from '../words'
import type { Typography } from './useTypography'

const abbr = (work: string) => worksById[work]?.abbr ?? work
const name = (work: string) => worksById[work]?.he ?? work

/** "ט״ז 2 · מ״א 1": which nosei keilim speak on the seif, each in its color, and how often. */
function Summary({ groups, colored }: { groups: CommentGroup<Comment>[]; colored: boolean }) {
  return (
    <Text variant="label">
      {groups.map((g, i) => (
        <React.Fragment key={g.work}>
          {i ? (
            <Text variant="label" color={SemanticColor.TextSecondary}>
              {' · '}
            </Text>
          ) : null}
          <Text variant="label" bold color={colored ? g.color.text : SemanticColor.TextAccent}>
            {abbr(g.work)}
          </Text>
          <Text variant="label" color={SemanticColor.TextSecondary}>{` ${g.comments.length}`}</Text>
        </React.Fragment>
      ))}
    </Text>
  )
}

interface MarginaliaProps {
  sefer: string
  siman: number
  groups: CommentGroup<Comment>[]
  open: boolean
  onToggle: () => void
  typography: Typography
}

/**
 * A seif's nosei keilim, inline under it as in a printed margin: a one-line
 * summary that opens to the comments, grouped by work in catalog order.
 */
export const Marginalia = React.memo(function Marginalia({
  sefer,
  siman,
  groups,
  open,
  onToggle,
  typography,
}: MarginaliaProps) {
  if (!groups.length) return null
  const textStyle: WordStyle = {
    content: true,
    secondary: true,
    rashiScript: typography.rashi,
    typeface: typography.rashi ? undefined : typography.commentaryTypeface,
  }
  const dhStyle: WordStyle = { ...textStyle, rashiScript: undefined, bold: true }
  return (
    <Stack gap="sm">
      <Touchable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={open ? 'Hide the nosei keilim' : 'Show the nosei keilim'}
        onPress={onToggle}
      >
        {/* Right-aligned under the Hebrew text, the chevron on its left. */}
        <Stack direction="rowReverse" align="center" gap="xs" paddingVertical="xs">
          <Summary groups={groups} colored={typography.colorLetters} />
          <Icon
            name={open ? 'chevron-up' : 'chevron-down'}
            size={14}
            color={SemanticColor.TextSecondary}
          />
        </Stack>
      </Touchable>
      {open
        ? groups.map((g) => (
            <Stack key={g.work} gap="xs" paddingStart="sm">
              <Stack direction="row" justify="end">
                <Text
                  variant="caption"
                  bold
                  color={typography.colorLetters ? g.color.text : SemanticColor.TextAccent}
                >
                  {name(g.work)}
                </Text>
              </Stack>
              {g.comments.map((c) => {
                const words = commentWords('reader', sefer, siman, g.work, c)
                return (
                  <Text key={c.sk} {...textStyle}>
                    <Text
                      content
                      secondary
                      bold
                      color={typography.colorLetters ? g.color.text : SemanticColor.TextMarker}
                    >
                      {`(${c.label}) `}
                    </Text>
                    {c.dh ? (
                      <Text {...dhStyle}>
                        <Words
                          {...words}
                          scope={`${words.scope}:dh`}
                          text={c.dh}
                          style={dhStyle}
                        />{' '}
                      </Text>
                    ) : null}
                    <Words {...words} text={typography.strip(c.text)} style={textStyle} />
                  </Text>
                )
              })}
            </Stack>
          ))
        : null}
    </Stack>
  )
})
