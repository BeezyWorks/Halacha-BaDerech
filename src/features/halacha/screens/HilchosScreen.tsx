import { Icon, RtlScope, SemanticColor, Stack, Text, Touchable } from '@beezyworks/design'
import { useLocalSearchParams, useRouter } from 'expo-router'
import React, { useCallback, useMemo } from 'react'

import { ListPage } from '@/components/ListPage'
import { simanHref } from '@/lib/navigation/hrefs'
import { gematria } from '../content/parse'
import { SimanRow } from '../components/SimanRow'
import { useSimanEntries } from '../hooks/useSeferTitles'
import type { SimanEntry } from '../search/searchSimanim'
import { seferName } from '../types'
import { hilchosOf, kitzurFor } from '../works'

const span = ([from, to]: [number, number]) =>
  from === to ? gematria(from) : `${gematria(from)}–${gematria(to)}`

/** The Kitzur's simanim on these hilchos, as a way across. */
function KitzurCard({ ranges }: { ranges: [number, number][] }) {
  const router = useRouter()
  return (
    <Touchable
      accessibilityRole="link"
      onPress={() => router.push(simanHref('kitzur', ranges[0][0]))}
    >
      {/* Right to left like the siman rows under it: the book on the right, the chevron on the left. */}
      <RtlScope>
        <Stack
          direction="rowReverse"
          align="center"
          gap="sm"
          padding="md"
          radius="lg"
          background={SemanticColor.SurfaceHighlight}
        >
          <Icon name="book-text" size={20} color={SemanticColor.TextAccent} />
          <Stack grow width={0}>
            <Text variant="label" color={SemanticColor.TextSecondary}>
              Also in
            </Text>
            <Text variant="bodyStrong">{`קיצור שו״ע ${ranges.map(span).join(', ')}`}</Text>
          </Stack>
          <Icon name="chevron-left" size={16} color={SemanticColor.TextAccent} />
        </Stack>
      </RtlScope>
    </Touchable>
  )
}

/** One section of a chelek ("הלכות שבת"): its simanim with their headings. */
export function HilchosScreen() {
  const params = useLocalSearchParams<{ sefer: string; index: string }>()
  const chelek = params.sefer
  const h = hilchosOf(chelek)[Number(params.index)]
  const all = useSimanEntries([chelek])[chelek]
  const entries = useMemo(() => (h ? (all ?? []).slice(h.from - 1, h.to) : []), [all, h])
  const kitzur = h ? kitzurFor(chelek, h.title) : undefined
  const header = useMemo(() => (kitzur ? <KitzurCard ranges={kitzur} /> : null), [kitzur])
  const renderItem = useCallback(
    (e: SimanEntry, i: number) => <SimanRow entry={e} isLast={i === entries.length - 1} />,
    [entries.length],
  )
  if (!h) return null
  return (
    <ListPage
      rtl
      title={h.title}
      subtitle={`${seferName(chelek)} · ${h.from === h.to ? gematria(h.from) : `${gematria(h.from)}–${gematria(h.to)}`}`}
      caption={`${h.to - h.from + 1} סימנים`}
      header={header}
      data={entries}
      keyExtractor={(e) => String(e.n)}
      renderItem={renderItem}
    />
  )
}
