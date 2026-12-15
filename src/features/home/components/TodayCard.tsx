import { Icon, SemanticColor, Stack, Text, Touchable } from '@beezyworks/design'
import { HDate } from '@hebcal/core'
import { useRouter } from 'expo-router'
import React from 'react'

import { simanHref } from '@/lib/navigation/hrefs'
import type { YomiReading } from '../yomi'

/** "ד׳ טבת" (the day and month, without the year). */
const hebrewDay = (date: Date) =>
  new HDate(date).renderGematriya(true).split(' ').slice(0, 2).join(' ')

/** Today's yomi schedules (Hebcal), each a button into its reading. */
export function TodayCard({ date, readings }: { date: Date; readings: YomiReading[] }) {
  const router = useRouter()
  return (
    <Stack
      background={SemanticColor.SurfaceCard}
      radius="lg"
      padding="sm"
      gap="xs"
      shadow="card"
      grow
    >
      <Stack paddingHorizontal="xs">
        <Text variant="caption" color={SemanticColor.TextSecondary}>
          {`Today · ${hebrewDay(date)}`}
        </Text>
      </Stack>
      {readings.map((r) => (
        // Each reading is a whole row to tap, as tall as a finger needs; the chevron leads on, at the left.
        <Stack key={r.id} grow>
          <Touchable
            accessibilityRole="button"
            accessibilityLabel={`${r.name} ${r.range}`}
            onPress={() => router.push(simanHref(r.start.sefer, r.start.siman, r.start.seif, r.sk))}
          >
            <Stack
              direction="rowReverse"
              align="center"
              gap="xs"
              minHeight={52}
              background={SemanticColor.EventMinorTint}
              radius="md"
              paddingHorizontal="sm"
              paddingVertical="xs"
            >
              <Stack grow width={0}>
                <Text variant="caption" color={SemanticColor.TextSecondary} numberOfLines={1}>
                  {r.name}
                </Text>
                <Text variant="label" bold numberOfLines={1}>
                  {r.range}
                </Text>
              </Stack>
              <Icon name="chevron-left" size={16} color={SemanticColor.EventMinor} />
            </Stack>
          </Touchable>
        </Stack>
      ))}
    </Stack>
  )
}
