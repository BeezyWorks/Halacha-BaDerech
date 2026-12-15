import { RtlScope, SemanticColor, Stack, Text } from '@beezyworks/design'
import { useLocalSearchParams } from 'expo-router'
import React, { useCallback, useMemo } from 'react'

import { ListPage } from '@/components/ListPage'
import { gematria } from '../content/parse'
import { seferById } from '../data/catalog'
import { SimanRow } from '../components/SimanRow'
import { useSimanEntries } from '../hooks/useSeferTitles'
import type { SimanEntry } from '../search/searchSimanim'
import { seferName } from '../types'
import { type Hilchos, hilchosOf } from '../works'

const range = (h: Hilchos) =>
  h.from === h.to ? gematria(h.from) : `${gematria(h.from)}–${gematria(h.to)}`

type Item = { kind: 'heading'; h: Hilchos } | { kind: 'siman'; e: SimanEntry; last: boolean }

/** The sefer's simanim under a heading per area of halacha (a siman two share goes under the first). */
function itemsOf(entries: SimanEntry[], hilchos: Hilchos[]): Item[] {
  if (!hilchos.length)
    return entries.map((e, i) => ({ kind: 'siman', e, last: i === entries.length - 1 }))
  const seen = new Set<number>()
  const items: Item[] = []
  for (const h of hilchos) {
    const simanim = entries.filter((e) => e.n >= h.from && e.n <= h.to && !seen.has(e.n))
    if (!simanim.length) continue
    simanim.forEach((e) => seen.add(e.n))
    items.push({ kind: 'heading', h })
    simanim.forEach((e, i) => items.push({ kind: 'siman', e, last: i === simanim.length - 1 }))
  }
  return items
}

/** A sefer's simanim, grouped by its hilchos (the Kitzur by its areas of halacha). */
export function SeferScreen() {
  const { sefer } = useLocalSearchParams<{ sefer: string }>()
  const hilchos = hilchosOf(sefer)
  const count = seferById(sefer)?.simanim ?? 0
  const entries = useSimanEntries([sefer])[sefer] ?? []
  const items = useMemo(() => itemsOf(entries, hilchos), [entries, hilchos])

  const renderItem = useCallback(
    (item: Item) =>
      item.kind === 'heading' ? (
        <RtlScope>
          <Stack
            direction="rowReverse"
            align="center"
            justify="spaceBetween"
            paddingTop="lg"
            paddingBottom="xs"
          >
            <Text variant="sectionHeader">{item.h.title}</Text>
            <Text variant="caption" color={SemanticColor.TextSecondary}>
              {range(item.h)}
            </Text>
          </Stack>
        </RtlScope>
      ) : (
        <SimanRow entry={item.e} isLast={item.last} />
      ),
    [],
  )

  return (
    <ListPage
      rtl
      title={seferName(sefer)}
      caption={`${count} סימנים`}
      data={items}
      keyExtractor={(item) =>
        item.kind === 'heading' ? `h:${item.h.title}/${item.h.from}` : String(item.e.n)
      }
      renderItem={renderItem}
    />
  )
}
