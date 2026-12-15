import { Icon, SemanticColor, Stack, Text, Touchable } from '@beezyworks/design'
import React from 'react'

import type { CommentGroup } from '../../reader/engine/types'
import type { Comment } from '../content/types'
import { worksById } from '../data/catalog'
import type { Typography } from './useTypography'

const abbr = (work: string) => worksById[work]?.abbr ?? work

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

/**
 * Under a seif, which nosei keilim speak on it: a button into the seif viewer,
 * where they are read beside the seif.
 */
export const Marginalia = React.memo(function Marginalia({
  groups,
  onOpen,
  typography,
}: {
  groups: CommentGroup<Comment>[]
  onOpen: () => void
  typography: Typography
}) {
  if (!groups.length) return null
  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel="Read the nosei keilim on this seif"
      onPress={onOpen}
    >
      {/* Right-aligned under the Hebrew text; the chevron on its left points onward, as Hebrew reads. */}
      <Stack direction="rowReverse" align="center" gap="xs" paddingVertical="xs">
        <Summary groups={groups} colored={typography.colorLetters} />
        <Icon name="chevron-left" size={14} color={SemanticColor.TextSecondary} />
      </Stack>
    </Touchable>
  )
})
