import { ListRow } from '@beezyworks/design'
import { useLocalSearchParams, useRouter } from 'expo-router'
import React, { useCallback } from 'react'

import { ListPage } from '@/components/ListPage'
import { hilchosHref } from '@/lib/navigation/hrefs'
import { gematria } from '../content/parse'
import { seferById } from '../data/catalog'
import { SimanRow } from '../components/SimanRow'
import { useSimanEntries } from '../hooks/useSeferTitles'
import type { SimanEntry } from '../search/searchSimanim'
import { seferName } from '../types'
import { type Hilchos, hilchosOf, shortHilchos } from '../works'

const range = (h: Hilchos) => (h.from === h.to ? gematria(h.from) : `${gematria(h.from)}–${gematria(h.to)}`)

/** A sefer's page: a Shulchan Aruch chelek lists its hilchos; the Kitzur (or any sefer without them), its simanim. */
export function SeferScreen() {
  const { sefer } = useLocalSearchParams<{ sefer: string }>()
  const router = useRouter()
  const hilchos = hilchosOf(sefer)
  const count = seferById(sefer)?.simanim ?? 0
  const entries = useSimanEntries([sefer], hilchos.length === 0)[sefer] ?? []

  const renderHilchos = useCallback(
    (h: Hilchos, i: number) => (
      <ListRow
        rtl
        title={shortHilchos(h.title)}
        value={range(h)}
        showChevron
        isLast={i === hilchos.length - 1}
        onPress={() => router.push(hilchosHref(sefer, i))}
      />
    ),
    [hilchos.length, router, sefer],
  )
  const renderSiman = useCallback(
    (e: SimanEntry, i: number) => <SimanRow entry={e} isLast={i === entries.length - 1} />,
    [entries.length],
  )

  return hilchos.length ? (
    <ListPage
      rtl
      title={seferName(sefer)}
      caption={`${hilchos.length} הלכות`}
      data={hilchos}
      keyExtractor={(h) => `${h.title}/${h.from}`}
      renderItem={renderHilchos}
    />
  ) : (
    <ListPage
      rtl
      title={seferName(sefer)}
      caption={`${count} סימנים`}
      data={entries}
      keyExtractor={(e) => String(e.n)}
      renderItem={renderSiman}
    />
  )
}
