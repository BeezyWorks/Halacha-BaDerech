import { SemanticColor, Text } from '@beezyworks/design'
import React from 'react'

import { Words, type WordsTarget } from '../../reader/components/Words'
import type { Unit } from '../content/types'

interface Props {
  unit: Unit
  label: string
  onPress?: () => void
  /** Makes every word long-pressable for the dictionary. */
  words?: WordsTarget
}

const DH_STYLE = { content: true, bold: true } as const
const TEXT_STYLE = { content: true } as const

/** One seif katan of the Mishna Berura: "(א)", its dibur hamaschil in bold, then the rest. An empty `label` is unnumbered text (Wikisource `n: 0`). */
export const MishnaBeruraSeifKatan = React.memo(function MishnaBeruraSeifKatan({
  unit,
  label,
  onPress,
  words,
}: Props) {
  const dh = unit.dh && unit.text.startsWith(unit.dh) ? unit.dh : ''
  const rest = unit.text.slice(dh.length)
  return (
    <Text content selectable={false} onPress={onPress}>
      {label ? (
        <Text content bold color={SemanticColor.TextMarker}>
          {`(${label}) `}
        </Text>
      ) : null}
      {dh ? (
        <Text content bold>
          {words ? (
            <Words
              {...words}
              scope={`${words.scope}:dh`}
              text={dh}
              style={DH_STYLE}
              onPress={onPress}
            />
          ) : (
            dh
          )}
        </Text>
      ) : null}
      {words ? <Words {...words} text={rest} style={TEXT_STYLE} onPress={onPress} /> : rest}
    </Text>
  )
})
