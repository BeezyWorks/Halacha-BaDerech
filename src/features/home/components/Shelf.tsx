import { Grid, Icon, ListRow, RtlScope, SemanticColor, Stack, Text, Touchable } from '@beezyworks/design'
import { useRouter } from 'expo-router'
import React from 'react'

import { gematria } from '@/features/halacha/content/parse'
import { SHELVES, hilchosOf, shortHilchos } from '@/features/halacha/works'
import { usePreferencesStore } from '@/features/settings/store/preferencesStore'
import { hilchosHref, seferHref } from '@/lib/navigation/hrefs'

const range = (from: number, to: number) => (from === to ? gematria(from) : `${gematria(from)}–${gematria(to)}`)

/** A tile per chelek and the Kitzur; under it, the selected chelek's hilchos with their simanim. */
export function Shelf() {
  const router = useRouter()
  const selected = usePreferencesStore((s) => s.homeShelf)
  const select = usePreferencesStore((s) => s.setHomeShelf)
  const shelf = SHELVES.find((s) => s.id === selected) ?? SHELVES[0]
  const hilchos = hilchosOf(shelf.id)

  return (
    <RtlScope>
      <Stack gap="md">
        <Grid columns={5} gap="sm" rtl>
          {SHELVES.map((s) => {
            const on = s.id === shelf.id
            return (
              <Touchable
                key={s.id}
                accessibilityRole="button"
                accessibilityLabel={s.name}
                accessibilityState={{ selected: on }}
                // The Kitzur has no hilchos sections: its tile opens its simanim.
                onPress={() => (s.id === 'kitzur' ? router.push(seferHref('kitzur')) : select(s.id))}
              >
                <Stack
                  align="center"
                  gap="xs"
                  paddingVertical="sm"
                  radius="md"
                  background={on ? SemanticColor.AccentPrimary : SemanticColor.SurfaceCard}
                  borderWidth={1}
                  borderColor={on ? SemanticColor.AccentPrimary : SemanticColor.BorderDefault}
                >
                  <Icon name={s.icon} size={22} color={on ? SemanticColor.TextOnAccent : SemanticColor.TextAccent} />
                  <Text variant="label" bold color={on ? SemanticColor.TextOnAccent : SemanticColor.TextPrimary}>
                    {s.short}
                  </Text>
                </Stack>
              </Touchable>
            )
          })}
        </Grid>
        <Stack background={SemanticColor.SurfaceCard} radius="lg" overflow="hidden" shadow="card">
          <Stack direction="row" align="center" justify="spaceBetween" paddingHorizontal="md" paddingVertical="sm">
            <Text variant="headline">{shelf.name}</Text>
            <Touchable accessibilityRole="link" onPress={() => router.push(seferHref(shelf.id))}>
              <Stack direction="row" align="center" gap="xs">
                <Text variant="label" color={SemanticColor.TextAccent}>
                  All simanim
                </Text>
                <Icon name="chevron-left" size={14} color={SemanticColor.TextAccent} />
              </Stack>
            </Touchable>
          </Stack>
          {hilchos.map((h, i) => (
            <ListRow
              key={`${h.title}/${h.from}`}
              rtl
              title={shortHilchos(h.title)}
              value={range(h.from, h.to)}
              showChevron
              isLast={i === hilchos.length - 1}
              onPress={() => router.push(hilchosHref(shelf.id, i))}
            />
          ))}
        </Stack>
      </Stack>
    </RtlScope>
  )
}
