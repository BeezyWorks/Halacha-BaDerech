import {
  DesignSystemProvider,
  HeaderTypeface,
  type SemanticColor,
  Stack,
  Text,
  useThemeMode,
} from '@beezyworks/design'
import React, { useMemo } from 'react'

import { usePreferencesStore } from '@/features/settings/store/preferencesStore'
import { brand } from '@/lib/brand'

/** English in its own size and line height: the DL has one reading size, so English gets a nested provider. */
export function EnglishScope({ children }: { children: React.ReactNode }) {
  const mode = useThemeMode()
  const content = usePreferencesStore((s) => s.content)
  const english = usePreferencesStore((s) => s.english)
  const selection = useMemo(
    () => ({ ...content, size: english.size, leading: english.leading }),
    [content, english],
  )
  return (
    <DesignSystemProvider
      mode={mode}
      brand={brand}
      content={selection}
      headerTypeface={HeaderTypeface.FrankRuhlLibre}
    >
      {children}
    </DesignSystemProvider>
  )
}

/** A unit's English, under its Hebrew: a colored rule beside it, as a layer. */
export function EnglishText({ text, rule }: { text: string; rule: SemanticColor }) {
  return (
    <EnglishScope>
      <Stack direction="row" gap="sm">
        <Stack width={3} radius="full" background={rule} />
        <Stack grow width={0}>
          <Text content="latin" secondary>
            {text}
          </Text>
        </Stack>
      </Stack>
    </EnglishScope>
  )
}
