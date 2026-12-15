import {
  Grid,
  RtlScope,
  SearchField,
  SemanticColor,
  Stack,
  Text,
  Touchable,
  formatGematriya,
} from '@beezyworks/design'
import React, { useMemo, useState } from 'react'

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

/** The siman picker (in the sheet): type a siman to go to it, or pick one from its hilchos. */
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
  const sections = useMemo(() => sectionsOf(sefer), [sefer])
  const typed = parseSimanNumber(query.trim())
  const count = seferById(sefer)?.simanim ?? 0
  const valid = typed !== undefined && typed >= 1 && typed <= count && isCovered(sefer, typed)

  return (
    <RtlScope>
      <Stack gap="lg" padding="md">
        <Stack gap="xs">
          <SearchField
            placeholder="Go to a siman · רנג"
            accessibilityLabel="Go to a siman"
            value={query}
            onChangeText={setQuery}
          />
          {valid ? (
            <Touchable accessibilityRole="button" onPress={() => onPick(typed)}>
              <Stack padding="sm" radius="md" background={SemanticColor.AccentTint}>
                <Text variant="bodyStrong" color={SemanticColor.TextAccent}>
                  {`סימן ${formatGematriya(typed)}`}
                </Text>
              </Stack>
            </Touchable>
          ) : null}
        </Stack>
        {sections.map((s) => (
          <Stack key={s.title} gap="sm">
            <Text variant="label" color={SemanticColor.TextSecondary}>
              {s.title}
            </Text>
            <Grid columns={8} gap="xs" rtl>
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
                      height={34}
                      radius="sm"
                      opacity={covered ? 1 : 0.35}
                      background={on ? SemanticColor.AccentPrimary : SemanticColor.SurfaceHighlight}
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
        ))}
      </Stack>
    </RtlScope>
  )
}
