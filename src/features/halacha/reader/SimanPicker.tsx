import {
  Grid,
  RtlScope,
  ScrollStack,
  SearchField,
  SemanticColor,
  Stack,
  Text,
  Touchable,
  formatGematriya,
} from '@beezyworks/design'
import React, { useEffect, useMemo, useState } from 'react'

import { useScrollRegistry } from '../../reader/hooks/useScrollRegistry'
import { isCovered } from '../coverage'
import { seferById } from '../data/catalog'
import { parseSimanNumber } from '../search/searchSimanim'
import { chelekOf, hilchosOf } from '../works'

interface Section {
  title: string
  simanim: number[]
}

/** The sefer's simanim grouped by hilchos (where a siman falls in two, the first); the Kitzur in one run. */
function sectionsOf(sefer: string): Section[] {
  const count = seferById(sefer)?.simanim ?? 0
  const all = Array.from({ length: count }, (_, i) => i + 1)
  const hilchos = hilchosOf(chelekOf(sefer))
  if (!hilchos.length) return [{ title: seferById(sefer)?.he ?? '', simanim: all }]
  const seen = new Set<number>()
  const sections: Section[] = []
  for (const h of hilchos) {
    const simanim = all.filter((n) => n >= h.from && n <= h.to && !seen.has(n))
    simanim.forEach((n) => seen.add(n))
    if (simanim.length) sections.push({ title: h.title, simanim })
  }
  const rest = all.filter((n) => !seen.has(n))
  if (rest.length) sections.push({ title: 'Other simanim', simanim: rest })
  return sections
}

const COLUMNS = 8
const CELL = 34
const CELL_GAP = 4
/** Rows of context kept above the current siman when the picker opens at it. */
const ABOVE = 140

/** The siman picker (in the sheet, which must not scroll it): type a siman to go to it, or pick one
 * from its hilchos. Opens at the current siman. */
export function SimanPicker({
  sefer,
  siman,
  onPick,
}: {
  sefer: string
  siman: number
  onPick: (n: number) => void
}) {
  const [query, setQuery] = useState('')
  const simanIn = (text: string) => {
    const n = parseSimanNumber(text.trim())
    return n !== undefined && isCovered(sefer, n) ? n : undefined
  }
  const typed = simanIn(query)

  return (
    <Stack fill>
      <Stack gap="xs" padding="md">
        <SearchField
          placeholder="Go to a siman · רנג"
          accessibilityLabel="Go to a siman"
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={(e) => {
            // The field's own text: the state may be a letter behind.
            const n = simanIn(e.nativeEvent.text)
            if (n) onPick(n)
          }}
        />
        {typed ? (
          <RtlScope>
            <Touchable accessibilityRole="button" onPress={() => onPick(typed)}>
              <Stack padding="sm" radius="md" background={SemanticColor.AccentTint}>
                <Text variant="bodyStrong" color={SemanticColor.TextAccent}>
                  {`סימן ${formatGematriya(typed)}`}
                </Text>
              </Stack>
            </Touchable>
          </RtlScope>
        ) : null}
      </Stack>
      <Sections sefer={sefer} siman={siman} onPick={onPick} />
    </Stack>
  )
}

/** Every siman under its hilchos, scrolled to the current one. Memoized: hundreds of cells that
 * typing in the field above must not redraw. */
const Sections = React.memo(function Sections({
  sefer,
  siman,
  onPick,
}: {
  sefer: string
  siman: number
  onPick: (n: number) => void
}) {
  const sections = useMemo(() => sectionsOf(sefer), [sefer])
  const { scrollRef, register, scrollToKeys } = useScrollRegistry()

  useEffect(() => {
    const section = sections.find((s) => s.simanim.includes(siman))
    if (!section) return
    const row = Math.floor(section.simanim.indexOf(siman) / COLUMNS)
    // The grid is laid out a moment after the sheet mounts.
    let tries = 0
    const timer = setInterval(() => {
      const keys = [`section:${section.title}`, `grid:${section.title}`]
      if (scrollToKeys(keys, row * (CELL + CELL_GAP), ABOVE, false) || ++tries > 20)
        clearInterval(timer)
    }, 50)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on open
  }, [])

  return (
    <ScrollStack scrollRef={scrollRef} padding="md" gap="lg" keyboardShouldPersistTaps="handled">
      <RtlScope>
        {sections.map((s) => (
          <Stack
            key={s.title}
            gap="sm"
            onLayout={(e) => register(`section:${s.title}`, e.nativeEvent.layout.y)}
          >
            <Text variant="label" color={SemanticColor.TextSecondary}>
              {s.title}
            </Text>
            <Stack onLayout={(e) => register(`grid:${s.title}`, e.nativeEvent.layout.y)}>
              <Grid columns={COLUMNS} gap={CELL_GAP} rtl>
                {s.simanim.map((n) => {
                  const on = n === siman
                  const covered = isCovered(sefer, n)
                  return (
                    <Touchable
                      key={n}
                      accessibilityRole="button"
                      accessibilityLabel={`סימן ${formatGematriya(n)}`}
                      disabled={!covered}
                      onPress={() => onPick(n)}
                    >
                      <Stack
                        align="center"
                        justify="center"
                        height={CELL}
                        radius="sm"
                        opacity={covered ? 1 : 0.35}
                        background={
                          on ? SemanticColor.AccentPrimary : SemanticColor.SurfaceHighlight
                        }
                      >
                        <Text
                          variant="label"
                          bold={on}
                          color={on ? SemanticColor.TextOnAccent : undefined}
                        >
                          {formatGematriya(n)}
                        </Text>
                      </Stack>
                    </Touchable>
                  )
                })}
              </Grid>
            </Stack>
          </Stack>
        ))}
      </RtlScope>
    </ScrollStack>
  )
})
