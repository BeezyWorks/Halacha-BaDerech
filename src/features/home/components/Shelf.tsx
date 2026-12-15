import { Icon, RtlScope, SemanticColor, Stack, Text, Touchable } from '@beezyworks/design'
import { useRouter } from 'expo-router'
import React from 'react'

import { gematria } from '@/features/halacha/content/parse'
import { SHELVES, hilchosOf, shortHilchos } from '@/features/halacha/works'
import { usePreferencesStore } from '@/features/settings/store/preferencesStore'
import { hilchosHref, seferHref } from '@/lib/navigation/hrefs'

const range = (from: number, to: number) =>
  from === to ? gematria(from) : `${gematria(from)}–${gematria(to)}`

/**
 * One card, as in the mockup: a strip of tabs across its top (each chelek and
 * the Kitzur), and under it the selected one's hilchos with their simanim.
 */
export function Shelf() {
  const router = useRouter()
  const selected = usePreferencesStore((s) => s.homeShelf)
  const select = usePreferencesStore((s) => s.setHomeShelf)
  const shelf = SHELVES.find((s) => s.id === selected) ?? SHELVES[0]
  const hilchos = hilchosOf(shelf.id)

  return (
    <RtlScope>
      <Stack background={SemanticColor.SurfaceCard} radius="lg" overflow="hidden" shadow="card">
        {/* Right to left: אורח חיים first. */}
        {/* Gold, as the mockup and the Today rows: the DL's ochre wash, a deeper step for the selected tab. */}
        <Stack
          direction="rowReverse"
          background={SemanticColor.EventMinorTint}
          accessibilityRole="tablist"
        >
          {SHELVES.map((s) => {
            const on = s.id === shelf.id
            return (
              <Stack key={s.id} grow width={0}>
                <Touchable
                  accessibilityRole="tab"
                  accessibilityLabel={s.name}
                  accessibilityState={{ selected: on }}
                  onPress={() => select(s.id)}
                >
                  <Stack
                    align="center"
                    gap="xs"
                    paddingVertical="sm"
                    background={on ? SemanticColor.EventMinorBorder : undefined}
                  >
                    <Icon
                      name={s.icon}
                      size={22}
                      color={on ? SemanticColor.TextPrimary : SemanticColor.TextSecondary}
                    />
                    <Text
                      variant="caption"
                      bold={on}
                      color={on ? SemanticColor.TextPrimary : SemanticColor.TextSecondary}
                      numberOfLines={1}
                    >
                      {s.name}
                    </Text>
                  </Stack>
                </Touchable>
              </Stack>
            )
          })}
        </Stack>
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
                minHeight={48}
                paddingVertical="sm"
                borderBottomWidth={i === hilchos.length - 1 ? undefined : 'hairline'}
                borderColor={SemanticColor.BorderDefault}
              >
                <Stack grow width={0}>
                  <Text variant="itemHeader">{shortHilchos(h.title)}</Text>
                </Stack>
                <Text variant="caption" color={SemanticColor.TextSecondary}>
                  {range(h.from, h.to)}
                </Text>
              </Stack>
            </Touchable>
          ))}
        </Stack>
        <Touchable accessibilityRole="link" onPress={() => router.push(seferHref(shelf.id))}>
          <Stack
            direction="row"
            align="center"
            justify="center"
            gap="xs"
            paddingVertical="sm"
            borderTopWidth="hairline"
            borderColor={SemanticColor.BorderDefault}
          >
            <Text variant="label" color={SemanticColor.TextAccent}>
              {`All simanim of ${shelf.name}`}
            </Text>
          </Stack>
        </Touchable>
      </Stack>
    </RtlScope>
  )
}
