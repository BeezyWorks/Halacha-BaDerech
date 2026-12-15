import { Icon, RtlScope, SemanticColor, Stack, Text, Touchable } from '@beezyworks/design'
import { useRouter } from 'expo-router'
import React from 'react'

import { gematria } from '@/features/halacha/content/parse'
import { SHELVES, hilchosOf, shortHilchos } from '@/features/halacha/works'
import { hilchosHref, seferHref } from '@/lib/navigation/hrefs'

const range = (from: number, to: number) =>
  from === to ? gematria(from) : `${gematria(from)}–${gematria(to)}`

/** One sefer as a column: its icon and name on a gold band, its hilchos below. */
function Column({ shelf }: { shelf: (typeof SHELVES)[number] }) {
  const router = useRouter()
  const hilchos = hilchosOf(shelf.id)
  return (
    <Stack background={SemanticColor.SurfaceCard} radius="lg" overflow="hidden" shadow="card">
      <Touchable
        accessibilityRole="link"
        accessibilityLabel={`All simanim of ${shelf.name}`}
        onPress={() => router.push(seferHref(shelf.id))}
      >
        <Stack
          align="center"
          gap="xs"
          paddingVertical="md"
          background={SemanticColor.EventMinorBorder}
        >
          <Icon name={shelf.icon} size={28} color={SemanticColor.TextPrimary} />
          <Text variant="itemHeader" bold numberOfLines={1}>
            {shelf.name}
          </Text>
        </Stack>
      </Touchable>
      <Stack paddingHorizontal="md" paddingVertical="xs">
        {hilchos.map((h, i) => (
          <Touchable
            key={`${h.title}/${h.from}`}
            accessibilityRole="link"
            onPress={() => router.push(hilchosHref(shelf.id, i))}
          >
            <Stack
              direction="rowReverse"
              align="center"
              justify="spaceBetween"
              gap="sm"
              minHeight={40}
              paddingVertical="xs"
              borderBottomWidth={i === hilchos.length - 1 ? undefined : 'hairline'}
              borderColor={SemanticColor.BorderDefault}
            >
              <Stack grow width={0}>
                <Text variant="label" numberOfLines={2}>
                  {shortHilchos(h.title)}
                </Text>
              </Stack>
              <Text variant="caption" color={SemanticColor.TextSecondary}>
                {range(h.from, h.to)}
              </Text>
            </Stack>
          </Touchable>
        ))}
      </Stack>
    </Stack>
  )
}

/**
 * The wide layout's shelf: every chelek and the Kitzur at once, side by
 * side, each with its hilchos. אורח חיים on the right.
 */
export function ShelfMap() {
  return (
    <RtlScope>
      <Stack direction="rowReverse" gap="md" align="start">
        {SHELVES.map((s) => (
          <Stack key={s.id} grow width={0}>
            <Column shelf={s} />
          </Stack>
        ))}
      </Stack>
    </RtlScope>
  )
}
