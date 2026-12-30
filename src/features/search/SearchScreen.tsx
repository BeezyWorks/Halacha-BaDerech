import {
  Chip,
  EmptyState,
  GlassIconButton,
  ListRow,
  RtlScope,
  Screen,
  ScrollStack,
  SearchField,
  SemanticColor,
  Stack,
  Text,
  Touchable,
  Icon,
} from '@beezyworks/design'
import { useRouter } from 'expo-router'
import React, { useEffect, useMemo, useState } from 'react'

import { simanHref, hilchosHref, hrefFor } from '@/lib/navigation/hrefs'
import { gematria } from '../halacha/content/parse'
import { seferById } from '../halacha/data/catalog'
import { useSimanEntries } from '../halacha/hooks/useSeferTitles'
import { useSiman } from '../halacha/hooks/useSiman'
import { parseSimanNumber, searchSimanim } from '../halacha/search/searchSimanim'
import { locationKey, seferShortName, seifLabel } from '../halacha/types'
import { chelekOf, hilchosAt } from '../halacha/works'
import { useHistoryStore } from '../history/store/historyStore'
import { useNotesStore } from '../notes/store/notesStore'
import { parseRef } from './parseRef'
import { fromUnitId } from './normalize'
import { queryWords, searchSefer, snippet } from './textSearch'
import { searchHilchos } from './topics'

/** The result groups, in chip order (right to left after All). */
const GROUPS = [
  { id: 'sa', label: 'שו״ע', sefarim: ['oc', 'yd', 'eh', 'cm'], unit: 'סעיפים' },
  { id: 'mb', label: 'מ״ב', sefarim: ['mb'], unit: 'ס״ק' },
  { id: 'ahs', label: 'ערוה״ש', sefarim: ['ahs-oc', 'ahs-yd', 'ahs-eh', 'ahs-cm'], unit: 'סעיפים' },
  { id: 'kitzur', label: 'קיצור', sefarim: ['kitzur'], unit: 'סעיפים' },
] as const
type Filter = 'all' | (typeof GROUPS)[number]['id'] | 'notes'

const ALL_SEFARIM = GROUPS.flatMap((g) => g.sefarim)
/** Hits a group shows under All before "Show more". */
const PREVIEW = 3
/** How many more "Show more" adds, and how many a single work starts with: each row loads its siman. */
const BATCH = 20

interface Hit {
  sefer: string
  siman: number
  n: number
}

interface TextHits {
  /** The query these are for: while a newer one is being searched, the older hits stay up. */
  query: string
  groups: Record<string, Hit[]>
}

const NO_HITS: Hit[] = []

/** The text search over each group's sefarim, for a settled query. */
function useTextHits(query: string): TextHits | undefined {
  const [hits, setHits] = useState<TextHits>()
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
        out[g.id] = lists.flatMap((ids, i) =>
          ids.map((id) => ({ sefer: g.sefarim[i], ...fromUnitId(id) })),
        )
      }
      if (!cancelled) setHits({ query, groups: out })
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
        router.push(
          mb
            ? simanHref('mb', hit.siman, undefined, hit.n)
            : simanHref(hit.sefer, hit.siman, hit.n),
        )
      }
    >
      <Stack gap="xs" padding="sm" radius="md" background={SemanticColor.SurfaceCard} shadow="card">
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

function ShowButton({
  label,
  icon,
  onPress,
}: {
  label: string
  icon: 'chevron-up' | 'chevron-down'
  onPress: () => void
}) {
  return (
    <Touchable accessibilityRole="button" onPress={onPress}>
      <Stack direction="row" align="center" gap="xs" paddingVertical="xs">
        <Text variant="label" bold color={SemanticColor.TextAccent}>
          {label}
        </Text>
        <Icon name={icon} size={14} color={SemanticColor.TextAccent} />
      </Stack>
    </Touchable>
  )
}

/** Before anything is typed: the simanim last read, to go back to. */
function Recent() {
  const router = useRouter()
  const recent = useHistoryStore((s) => s.recentLocations)
  if (!recent.length) return null
  return (
    <Stack gap="xs">
      <Text variant="label" bold color={SemanticColor.TextSecondary} align="right">
        Recent
      </Text>
      <Stack
        background={SemanticColor.SurfaceCard}
        radius="lg"
        paddingHorizontal="md"
        shadow="card"
      >
        {recent.map((l, i) => (
          <ListRow
            key={locationKey(l)}
            rtl
            isLast={i === recent.length - 1}
            title={seifLabel(l)}
            subtitle={hilchosAt(chelekOf(l.sefer), l.siman)?.title}
            showChevron
            onPress={() => router.push(hrefFor(l))}
          />
        ))}
      </Stack>
    </Stack>
  )
}

function Group({
  label,
  unit,
  hits,
  words,
  initial,
}: {
  label: string
  unit: string
  hits: Hit[]
  words: string[]
  /** How many to show before "Show more". */
  initial: number
}) {
  const [count, setCount] = useState(initial)
  useEffect(() => setCount(initial), [hits, initial])
  if (!hits.length) return null
  const more = Math.min(BATCH, hits.length - count)
  return (
    <Stack gap="sm">
      <Text variant="label" bold color={SemanticColor.TextSecondary} align="right">
        {`${label} · ${hits.length} ${unit}`}
      </Text>
      {hits.slice(0, count).map((h) => (
        <HitRow key={`${h.sefer}/${h.siman}/${h.n}`} hit={h} words={words} />
      ))}
      {more > 0 || count > initial ? (
        <Stack direction="row" gap="lg">
          {more > 0 ? (
            <ShowButton
              label={`Show ${more} more`}
              icon="chevron-down"
              onPress={() => setCount((c) => c + BATCH)}
            />
          ) : null}
          {count > initial ? (
            <ShowButton label="Show less" icon="chevron-up" onPress={() => setCount(initial)} />
          ) : null}
        </Stack>
      ) : null}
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

  // A bare siman number ("52", "נב", even "5") lists that siman in every sefer (or the
  // chosen work's), so it surfaces whole rather than as one of six headings.
  const number = useMemo(() => parseSimanNumber(trimmed), [trimmed])
  const entries = useSimanEntries(ALL_SEFARIM, trimmed.length > 1 || number !== undefined)
  const scope = useMemo(() => {
    const group = GROUPS.find((g) => g.id === filter)
    return (number !== undefined && group ? group.sefarim : ALL_SEFARIM).map((id) => ({ id }))
  }, [number, filter])
  const headings = useMemo(
    () =>
      (trimmed.length > 1 || number !== undefined) && !ref
        ? searchSimanim(trimmed, scope, entries).simanim.slice(
            0,
            number !== undefined ? undefined : 6,
          )
        : [],
    [trimmed, number, ref, scope, entries],
  )
  const hilchos = useMemo(() => searchHilchos(trimmed), [trimmed])
  const noteHits = useMemo(
    () =>
      trimmed ? notes.filter((n) => n.text.toLowerCase().includes(trimmed.toLowerCase())) : [],
    [notes, trimmed],
  )

  // Nothing under the chosen filter, once the search for exactly this query has finished.
  const settled = !words.length || hits?.query === trimmed
  const inText = GROUPS.some(
    (g) => (filter === 'all' || filter === g.id) && hits?.groups[g.id]?.length,
  )
  const inHeadings =
    (filter === 'all' || (number !== undefined && filter !== 'notes')) &&
    (headings.length > 0 || hilchos.length > 0)
  const inNotes = (filter === 'all' || filter === 'notes') && noteHits.length > 0
  const nothing = !!trimmed && settled && !ref && !inText && !inHeadings && !inNotes

  const chips: { id: Filter; label: string }[] = [
    { id: 'all', label: 'All' },
    ...GROUPS.map((g) => ({ id: g.id as Filter, label: g.label })),
    { id: 'notes', label: 'My notes' },
  ]

  return (
    <Screen width="content" edgeToEdge>
      {/* Laid out as Home's top row, so the field stays where it was as this screen fades in. */}
      <Stack
        direction="row"
        align="center"
        gap="sm"
        paddingHorizontal="md"
        paddingTop="md"
        paddingBottom="sm"
      >
        <Stack grow width={0}>
          <SearchField
            autoFocus
            placeholder="Search or go to · או״ח רנג ב"
            accessibilityLabel="Search"
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={(e) => {
              // The field's own text: the state may be a letter behind.
              const typed = parseRef(e.nativeEvent.text.trim())
              if (typed) router.push(hrefFor(typed))
            }}
          />
        </Stack>
        <GlassIconButton
          inline
          name="close"
          accessibilityLabel="Close search"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
      </Stack>
      {/* The filters wrap, right to left with All first. */}
      <Stack direction="rowReverse" wrap gap="xs" paddingHorizontal="md" paddingBottom="xs">
        {chips.map((c) => (
          <Chip
            key={c.id}
            label={c.label}
            selected={filter === c.id}
            onPress={() => setFilter(c.id)}
          />
        ))}
      </Stack>
      <ScrollStack padding="md" gap="lg" keyboardShouldPersistTaps="handled">
        <RtlScope>
          <Stack gap="lg">
            {trimmed ? null : <Recent />}
            {ref ? (
              <ListRow
                rtl
                title={`Go to ${seifLabel(ref)}`}
                showChevron
                onPress={() => router.push(hrefFor(ref))}
              />
            ) : null}
            {inHeadings ? (
              <Stack gap="xs">
                <Text variant="label" bold color={SemanticColor.TextSecondary} align="right">
                  {number !== undefined ? `סימן ${gematria(number)}` : 'Headings'}
                </Text>
                <Stack
                  background={SemanticColor.SurfaceCard}
                  radius="lg"
                  paddingHorizontal="md"
                  shadow="card"
                >
                  {hilchos.map(({ chelek, i, h }, n) => (
                    <ListRow
                      key={`${chelek}/${i}`}
                      rtl
                      isLast={!headings.length && n === hilchos.length - 1}
                      title={h.title}
                      subtitle={seferById(chelek)?.he}
                      showChevron
                      onPress={() => router.push(hilchosHref(chelek, i))}
                    />
                  ))}
                  {headings.map((e, n) => (
                    <ListRow
                      key={`${e.sefer}/${e.n}`}
                      rtl
                      isLast={n === headings.length - 1}
                      title={`${seferShortName(e.sefer)} ${gematria(e.n)}`}
                      subtitle={e.title}
                      showChevron
                      dimmed={!e.covered}
                      onPress={e.covered ? () => router.push(simanHref(e.sefer, e.n)) : undefined}
                    />
                  ))}
                </Stack>
              </Stack>
            ) : null}
            {hits
              ? GROUPS.filter((g) => filter === 'all' || filter === g.id).map((g) => (
                  <Group
                    key={g.id}
                    label={g.label}
                    unit={g.unit}
                    hits={hits.groups[g.id] ?? NO_HITS}
                    words={words}
                    initial={filter === 'all' ? PREVIEW : BATCH}
                  />
                ))
              : null}
            {(filter === 'all' || filter === 'notes') && noteHits.length ? (
              <Stack gap="xs">
                <Text variant="label" bold color={SemanticColor.TextSecondary} align="right">
                  {`My notes · ${noteHits.length}`}
                </Text>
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
            {nothing ? (
              <EmptyState
                title={
                  filter === 'all'
                    ? 'Nothing found'
                    : `Nothing found in ${chips.find((c) => c.id === filter)?.label}`
                }
                actionLabel={filter === 'all' ? undefined : 'Search everything'}
                onAction={() => setFilter('all')}
              />
            ) : null}
          </Stack>
        </RtlScope>
      </ScrollStack>
    </Screen>
  )
}
