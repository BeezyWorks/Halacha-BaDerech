import { Icon, RtlScope, SemanticColor, Stack, Text, Touchable } from '@beezyworks/design'
import { useRouter } from 'expo-router'
import React from 'react'

import { simanHref } from '@/lib/navigation/hrefs'
import { adjacentSiman } from '../coverage'
import { useSimanEntries } from '../hooks/useSeferTitles'
import { simanLabel } from '../types'

/** After a siman's last seif: the way on to the next one, by name. */
export function NextSiman({ sefer, siman }: { sefer: string; siman: number }) {
  const router = useRouter()
  const next = adjacentSiman(sefer, siman, 1)
  const entries = useSimanEntries([sefer])[sefer]
  if (!next) return null
  const title = entries?.[next - 1]?.title
  return (
    <Touchable
      accessibilityRole="link"
      accessibilityLabel={`Next: ${simanLabel(next)}`}
      onPress={() => router.replace(simanHref(sefer, next))}
    >
      <RtlScope>
        <Stack
          direction="rowReverse"
          align="center"
          gap="sm"
          padding="md"
          radius="lg"
          background={SemanticColor.SurfaceHighlight}
        >
          <Stack grow width={0} gap="xs">
            <Text variant="label" color={SemanticColor.TextSecondary}>
              Next
            </Text>
            <Text variant="bodyStrong">{simanLabel(next)}</Text>
            {title ? (
              <Text variant="detail" numberOfLines={2}>
                {title}
              </Text>
            ) : null}
          </Stack>
          <Icon name="chevron-left" size={16} color={SemanticColor.TextAccent} />
        </Stack>
      </RtlScope>
    </Touchable>
  )
}
