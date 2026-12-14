import {
  Chip,
  ChipScroller,
  ListRow,
  RtlScope,
  Screen,
  ScrollStack,
  SearchField,
  SemanticColor,
  Stack,
  Text,
  Touchable,
} from '@beezyworks/design'
import { useRouter } from 'expo-router'
import React, { useEffect, useMemo, useState } from 'react'

import { simanHref, hilchosHref, hrefFor } from '@/lib/navigation/hrefs'
import { gematria } from '../halacha/content/parse'
import { seferById } from '../halacha/data/catalog'
import { useSimanEntries } from '../halacha/hooks/useSeferTitles'
import { useSiman } from '../halacha/hooks/useSiman'
import { searchSimanim } from '../halacha/search/searchSimanim'
import { seferShortName, seifLabel } from '../halacha/types'
import { hilchosOf } from '../halacha/works'
import { useNotesStore } from '../notes/store/notesStore'
import { parseRef } from './parseRef'
import { fromUnitId } from './normalize'
import { queryWords, searchSefer, snippet } from './textSearch'

/** The result groups, in chip order (right to left after All). */
const GROUPS = [
  { id: 'sa', label: 'שו״ע', sefarim: ['oc', 'yd', 'eh', 'cm'], unit: 'סעיפים' },
  { id: 'mb', label: 'מ״ב', sefarim: ['mb'], unit: 'ס״ק' },
  { id: 'ahs', label: 'ערוה״ש', sefarim: ['ahs-oc', 'ahs-yd', 'ahs-eh', 'ahs-cm'], unit: 'סעיפים' },
  { id: 'kitzur', label: 'קיצור', sefarim: ['kitzur'], unit: 'סעיפים' },
] as const
type Filter = 'all' | (typeof GROUPS)[number]['id'] | 'notes'

const ALL_SEFARIM = GROUPS.flatMap((g) => g.sefarim)
const PAGE = 10
const PREVIEW = 3

interface Hit {
  sefer: string
  siman: number
  n: number
}

/** The text search over each group's sefarim, for a settled query. */
function useTextHits(query: string): Record<string, Hit[]> | undefined {
  const [hits, setHits] = useState<Record<string, Hit[]>>()
  useEffect(() => {
    const words = queryWords(query)
    if (!words.length) {
      setHits(undefined)
      return
    }
    let cancelled = false
    const timer = setTimeout(async () => {
      const out: Record<string, Hit[]> = {}
      for (const g of GROUPS) {
        const lists = await Promise.all(g.sefarim.map((s) => searchSefer(s, words)))
        out[g.id] = lists.flatMap((ids, i) => ids.map((id) => ({ sefer: g.sefarim[i], ...fromUnitId(id) })))
      }
      if (!cancelled) setHits(out)
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [query])
  return hits
}

/** One hit: where it is, and its words around the match. */
function HitRow({ hit, words }: { hit: Hit; words: string[] }) {
  const router = useRouter()
  const state = useSiman(hit.sefer, hit.siman)
  const unit = state.status === 'ready' ? state.bundle.seifim.find((u) => u.n === hit.n) : undefined
  const s = unit ? snippet(unit.text, words) : undefined
  const mb = hit.sefer === 'mb'
  const where = `${seferShortName(hit.sefer)} ${gematria(hit.siman)}${mb ? ` ס״ק ${gematria(hit.n)}` : `:${gematria(hit.n)}`}`
  return (
    <Touchable
      accessibilityRole="link"
      onPress={() =>
        router.push(mb ? simanHref('mb', hit.siman, undefined, hit.n) : simanHref(hit.sefer, hit.siman, hit.n))
      }
    >
      <Stack gap="xs" paddingVertical="sm" borderBottomWidth="hairline" borderColor={SemanticColor.BorderDefault}>
        <Text variant="label" bold color={SemanticColor.TextAccent}>
          {where}
        </Text>
        <Text variant="body" numberOfLines={3}>
          {s ? (
            <>
              {s.before}
              <Text variant="body" bold highlight={SemanticColor.AccentTint}>
                {s.match}
              </Text>
              {s.after}
            </>
          ) : (
            ' '
          )}
        </Text>
      </Stack>
    </Touchable>
  )
}

function Group({
  label,
  unit,
  hits,
  words,
  initial,
  onOnly,
}: {
  label: string
  unit: string
  hits: Hit[]
  words: string[]
  initial: number
  onOnly?: () => void
}) {
  const [shown, setShown] = useState(initial)
  useEffect(() => setShown(initial), [hits, initial])
  if (!hits.length) return null
  const more = Math.min(PAGE, hits.length - shown)
  return (
    <Stack gap="xs">
      <Stack direction="row" align="center" justify="spaceBetween">
        <Text variant="headline">{`${label} · ${hits.length} ${unit}`}</Text>
        {onOnly ? (
          <Touchable accessibilityRole="button" onPress={onOnly}>
            <Text variant="label" color={SemanticColor.TextAccent}>{`Only ${label} ›`}</Text>
          </Touchable>
        ) : null}
      </Stack>
      {hits.slice(0, shown).map((h) => (
        <HitRow key={`${h.sefer}/${h.siman}/${h.n}`} hit={h} words={words} />
      ))}
      <Stack direction="row" gap="md" paddingTop="xs">
        {more > 0 ? (
          <Touchable accessibilityRole="button" onPress={() => setShown((n) => n + PAGE)}>
            <Text variant="label" color={SemanticColor.TextAccent}>{`Show ${more} more`}</Text>
          </Touchable>
        ) : null}
        {shown > initial ? (
          <Touchable accessibilityRole="button" onPress={() => setShown(initial)}>
            <Text variant="label" color={SemanticColor.TextAccent}>
              Show less
            </Text>
          </Touchable>
        ) : null}
      </Stack>
    </Stack>
  )
}

/** Search or go to: a reference opens directly; otherwise headings, the text of each work, and notes. */
export function SearchScreen() {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const trimmed = query.trim()
  const words = useMemo(() => queryWords(trimmed), [trimmed])
  const ref = useMemo(() => parseRef(trimmed), [trimmed])
  const hits = useTextHits(trimmed)
  const notes = useNotesStore((s) => s.notes)

  const entries = useSimanEntries(ALL_SEFARIM, trimmed.length > 1)
  const scope = useMemo(() => ALL_SEFARIM.map((id) => ({ id })), [])
  const headings = useMemo(
    () => (trimmed.length > 1 && !ref ? searchSimanim(trimmed, scope, entries).simanim.slice(0, 6) : []),
    [trimmed, ref, scope, entries],
  )
  const hilchos = useMemo(
    () =>
      trimmed.length > 1
        ? (['oc', 'yd', 'eh', 'cm'] as const).flatMap((c) =>
            hilchosOf(c)
              .map((h, i) => ({ chelek: c, i, h }))
              .filter(({ h }) => h.title.includes(trimmed)),
          )
        : [],
    [trimmed],
  )
  const noteHits = useMemo(
    () => (trimmed ? notes.filter((n) => n.text.toLowerCase().includes(trimmed.toLowerCase())) : []),
    [notes, trimmed],
  )

  const chips: { id: Filter; label: string }[] = [
    { id: 'all', label: 'All' },
    ...GROUPS.map((g) => ({ id: g.id as Filter, label: g.label })),
    { id: 'notes', label: 'My notes' },
  ]

  return (
    <Screen width="content">
      <Stack direction="row" align="center" gap="sm" paddingHorizontal="md" paddingVertical="sm">
        <Stack grow width={0}>
          <SearchField
            autoFocus
            placeholder="Search or go to · או״ח רנג ב"
            accessibilityLabel="Search"
            value={query}
            onChangeText={setQuery}
          />
        </Stack>
        <Touchable accessibilityRole="button" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
          <Text variant="bodyStrong" color={SemanticColor.TextAccent}>
            Cancel
          </Text>
        </Touchable>
      </Stack>
      <ChipScroller rtl gap="xs" padding="sm">
        {chips.map((c) => (
          <Chip key={c.id} label={c.label} selected={filter === c.id} onPress={() => setFilter(c.id)} />
        ))}
      </ChipScroller>
      <ScrollStack padding="md" gap="lg" keyboardShouldPersistTaps="handled">
        <RtlScope>
          <Stack gap="lg">
            {ref ? (
              <ListRow rtl title={`Go to ${seifLabel(ref)}`} showChevron onPress={() => router.push(hrefFor(ref))} />
            ) : null}
            {filter === 'all' && (headings.length || hilchos.length) ? (
              <Stack gap="xs">
                <Text variant="label" color={SemanticColor.TextSecondary}>
                  Headings
                </Text>
                {hilchos.map(({ chelek, i, h }) => (
                  <ListRow
                    key={`${chelek}/${i}`}
                    rtl
                    title={h.title}
                    subtitle={seferById(chelek)?.he}
                    showChevron
                    onPress={() => router.push(hilchosHref(chelek, i))}
                  />
                ))}
                {headings.map((e) => (
                  <ListRow
                    key={`${e.sefer}/${e.n}`}
                    rtl
                    title={`${seferShortName(e.sefer)} ${gematria(e.n)}`}
                    subtitle={e.title}
                    showChevron
                    dimmed={!e.covered}
                    onPress={e.covered ? () => router.push(simanHref(e.sefer, e.n)) : undefined}
                  />
                ))}
              </Stack>
            ) : null}
            {hits
              ? GROUPS.filter((g) => filter === 'all' || filter === g.id).map((g) => (
                  <Group
                    key={g.id}
                    label={g.label}
                    unit={g.unit}
                    hits={hits[g.id] ?? []}
                    words={words}
                    initial={filter === 'all' ? PREVIEW : PAGE}
                    onOnly={filter === 'all' ? () => setFilter(g.id) : undefined}
                  />
                ))
              : null}
            {(filter === 'all' || filter === 'notes') && noteHits.length ? (
              <Stack gap="xs">
                <Text variant="headline">{`My notes · ${noteHits.length}`}</Text>
                {noteHits.map((n) => (
                  <ListRow
                    key={n.id}
                    rtl
                    title={seifLabel(n.location)}
                    subtitle={n.text}
                    showChevron
                    onPress={() => router.push(hrefFor(n.location))}
                  />
                ))}
              </Stack>
            ) : null}
            {trimmed && hits && !ref && !Object.values(hits).some((h) => h.length) && !noteHits.length ? (
              <Text variant="body" color={SemanticColor.TextSecondary}>
                Nothing found.
              </Text>
            ) : null}
          </Stack>
        </RtlScope>
      </ScrollStack>
    </Screen>
  )
}
