import { SemanticColor, Stack, Text, Touchable, formatGematriya } from '@beezyworks/design'
import { useRouter } from 'expo-router'
import React from 'react'

import { gematria } from '@/features/halacha/content/parse'
import { type SeifLocation, seferName } from '@/features/halacha/types'
import { chelekOf, hilchosAt, shortHilchos } from '@/features/halacha/works'
import { hrefFor } from '@/lib/navigation/hrefs'

/** Where the user left off: the sefer, siman and seif, and the hilchos it is in. Ink on the brand color. */
export function ContinueCard({ location }: { location: SeifLocation }) {
  const router = useRouter()
  const hilchos = hilchosAt(chelekOf(location.sefer), location.siman)
  return (
    <Touchable accessibilityRole="button" onPress={() => router.push(hrefFor(location))}>
      <Stack
        background={SemanticColor.AccentPrimary}
        radius="lg"
        padding="md"
        gap="xs"
        minHeight={200}
      >
        <Text variant="caption" color={SemanticColor.TextOnAccent}>
          Continue
        </Text>
        <Text variant="titleLarge" bold color={SemanticColor.TextOnAccent} numberOfLines={2}>
          {seferName(location.sefer)}
        </Text>
        <Text variant="body" color={SemanticColor.TextOnAccent}>
          {`${formatGematriya(location.siman)} · סעיף ${gematria(location.seif)}`}
        </Text>
        <Stack grow />
        {hilchos ? (
          <Text variant="detail" color={SemanticColor.TextOnAccent} numberOfLines={1}>
            {shortHilchos(hilchos.title)}
          </Text>
        ) : null}
      </Stack>
    </Touchable>
  )
}
