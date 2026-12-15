import { SemanticColor, Stack, Text, Touchable } from '@beezyworks/design'
import React from 'react'

import type { ChelekWork } from '../../settings/store/preferencesStore'
import { WORK_LABEL } from '../works'

interface WorkSwitchProps {
  works: ChelekWork[]
  /** The works that have this siman; the others are dimmed. */
  available: ReadonlySet<ChelekWork>
  value: ChelekWork
  onChange: (work: ChelekWork) => void
}

/** שו״ע / מ״ב / ערוה״ש, right to left: the works this chelek can be read in. */
export function WorkSwitch({ works, available, value, onChange }: WorkSwitchProps) {
  return (
    <Stack
      direction="row"
      padding="xs"
      gap="xs"
      radius="full"
      background={SemanticColor.SurfaceHighlight}
    >
      {[...works].reverse().map((w) => {
        const on = w === value
        const has = available.has(w)
        return (
          <Touchable
            key={w}
            accessibilityRole="button"
            accessibilityState={{ selected: on, disabled: !has }}
            accessibilityLabel={WORK_LABEL[w]}
            disabled={!has || on}
            onPress={() => onChange(w)}
          >
            <Stack
              paddingHorizontal="md"
              paddingVertical="xs"
              radius="full"
              opacity={has ? 1 : 0.35}
              background={on ? SemanticColor.SurfaceCard : undefined}
              shadow={on ? 'card' : undefined}
            >
              <Text
                variant="label"
                bold={on}
                color={on ? SemanticColor.TextAccent : SemanticColor.TextSecondary}
              >
                {WORK_LABEL[w]}
              </Text>
            </Stack>
          </Touchable>
        )
      })}
    </Stack>
  )
}
