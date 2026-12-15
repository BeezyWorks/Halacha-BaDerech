import { SemanticColor, Stack, Text, Touchable } from '@beezyworks/design'
import React from 'react'

import type { WorkColor } from '../../reader/engine/types'

interface LayerChipProps {
  label: string
  /** The work's color, as its spans and letters are drawn; none for a layer without one (English). */
  color?: WorkColor
  selected: boolean
  onPress: () => void
}

/**
 * A reader layer toggle in its work's color, so the chips double as the key to the text's colors:
 * on, it is washed and outlined in the color with a solid dot; off, plain with a faded dot.
 */
export function LayerChip({ label, color, selected, onPress }: LayerChipProps) {
  const ink = color?.text ?? SemanticColor.AccentPrimary
  return (
    <Touchable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected }}
      onPress={onPress}
    >
      <Stack
        direction="rowReverse"
        align="center"
        gap="xs"
        radius="full"
        paddingHorizontal="md"
        minHeight={34}
        borderWidth={1}
        borderColor={selected ? ink : SemanticColor.BorderDefault}
        background={
          selected ? (color?.tint ?? SemanticColor.AccentTint) : SemanticColor.SurfaceCard
        }
      >
        {color ? (
          <Stack
            width={8}
            height={8}
            radius="full"
            background={ink}
            opacity={selected ? 1 : 0.35}
          />
        ) : null}
        <Text variant="label" bold={selected} color={selected ? ink : SemanticColor.TextSecondary}>
          {label}
        </Text>
      </Stack>
    </Touchable>
  )
}
