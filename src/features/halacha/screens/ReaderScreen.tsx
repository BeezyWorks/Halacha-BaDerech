import {
  ChipScroller,
  EmptyState,
  GlassBackButton,
  GlassIconButton,
  Screen,
  ScrollStack,
  SemanticColor,
  Stack,
  Text,
  Touchable,
  formatGematriya,
} from '@beezyworks/design'
import { useLocalSearchParams, useRouter } from 'expo-router'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native'

import { simanHref } from '@/lib/navigation/hrefs'
import { useHistoryStore } from '../../history/store/historyStore'
import { groupComments } from '../../reader/engine/commentary'
import type { CommentGroup } from '../../reader/engine/types'
import { useScrollRegistry } from '../../reader/hooks/useScrollRegistry'
import { useCommentaryStore } from '../../settings/store/commentaryStore'
import { type ChelekWork, usePreferencesStore } from '../../settings/store/preferencesStore'
import { useSheet } from '../../sheet/SheetRoot'
import { WORK_ORDER, workColor } from '../colors'
import type { Comment, SimanBundle, Unit } from '../content/types'
import { adjacentSiman } from '../coverage'
import { worksById } from '../data/catalog'
import { useMarkedSeifim } from '../hooks/useSeifReaderEffects'
import { useSeifSelection } from '../hooks/useSeifSelection'
import { useSiman } from '../hooks/useSiman'
import { useWorkSettings } from '../hooks/useWorkSettings'
import { LayerChip } from '../reader/LayerChip'
import { MbSeifBlock, SeifBlock } from '../reader/SeifBlocks'
import { SimanPicker } from '../reader/SimanPicker'
import { SimanPill } from '../reader/SimanPill'
import { WorkSwitch } from '../reader/WorkSwitch'
import { useTypography } from '../reader/useTypography'
import { seferName } from '../types'
import { chelekOf, seferFor, workOf, worksOf, worksWithSiman } from '../works'

/** The English layer is toggled like a nosei keilim, stored with them per sefer. */
export const ENGLISH = 'english'

/** How far below the top of the view a seif must start to count as the one being read. */
const READING_LINE = 120

const EMPTY_UNITS: Unit[] = []
const NO_GROUPS: CommentGroup<Comment>[] = []

/** One siman in one work: the header (back, work switch, appearance), its layers and title, its seifim, and the pill. */
export function ReaderScreen() {
  const params = useLocalSearchParams<{ sefer: string; siman: string; seif?: string; sk?: string }>()
  const sefer = params.sefer
  const siman = Number(params.siman)
  const loaded = useSiman(sefer, siman)
  // While another work's text loads, keep showing the one on screen: switching works swaps the
  // text in place instead of blanking the page.
  const shown = useRef(loaded)
  if (loaded.status !== 'loading') shown.current = loaded
  const state = loaded.status === 'loading' ? shown.current : loaded
  const router = useRouter()
  const chelek = chelekOf(sefer)
  const work = workOf(sefer)
  const setWorkFor = usePreferencesStore((s) => s.setWorkFor)

  useEffect(() => {
    if (work !== 'kitzur') setWorkFor(chelek, work)
  }, [chelek, work, setWorkFor])

  const back = useCallback(() => (router.canGoBack() ? router.back() : router.replace('/')), [router])

  const works = worksOf(chelek)
  const available = useMemo(() => new Set(worksWithSiman(chelek, siman)), [chelek, siman])

  return (
    <Screen width="reader">
      <Stack direction="row" align="center" gap="sm" paddingHorizontal="md" paddingVertical="sm">
        <GlassBackButton inline accessibilityLabel="Back" onPress={back} />
        <Stack grow width={0} align="center">
          {works.length > 1 && work !== 'kitzur' ? (
            <WorkSwitch
              works={works}
              available={available}
              value={work}
              onChange={(w: ChelekWork) => {
                setWorkFor(chelek, w)
                // The same page in another work: change the route's params rather than navigate, and
                // keep the seif where the two works share the Shulchan Aruch's seifim (שו״ע and מ״ב).
                const last = useHistoryStore.getState().lastLocation
                const sameSeifim = w !== 'ahs' && work !== 'ahs'
                const seif = sameSeifim && last?.sefer === sefer && last.siman === siman ? last.seif : undefined
                router.setParams({ sefer: seferFor(chelek, w), seif: seif ? String(seif) : undefined, sk: undefined })
              }}
            />
          ) : (
            <Text variant="headline" numberOfLines={1}>
              {seferName(sefer)}
            </Text>
          )}
        </Stack>
        <GlassIconButton
          inline
          name="text-size"
          accessibilityLabel="Appearance"
          onPress={() => router.push('/appearance')}
        />
      </Stack>
      {state.status === 'ready' ? (
        <SimanBody
          key={`${state.bundle.sefer}/${state.bundle.siman}`}
          bundle={state.bundle}
          initialSeif={Number(params.seif) || undefined}
          initialSk={Number(params.sk) || undefined}
        />
      ) : state.status === 'missing' ? (
        <EmptyState
          icon="book-text"
          title="Not available"
          subtitle={`${seferName(sefer)} has no openly licensed text for this siman.`}
          actionLabel="Back"
          onAction={back}
        />
      ) : null}
    </Screen>
  )
}

function SimanBody({
  bundle,
  initialSeif,
  initialSk,
}: {
  bundle: SimanBundle
  initialSeif?: number
  initialSk?: number
}) {
  const { sefer, siman } = bundle
  const router = useRouter()
  const sheet = useSheet()
  const isMb = sefer === 'mb'
  const { scrollRef, register, scrollToKeys, positionOf } = useScrollRegistry()
  const { enabled, comments } = useWorkSettings(bundle)
  const toggleWork = useCommentaryStore((s) => s.toggleWork)
  const typography = useTypography()
  const openAll = usePreferencesStore((s) => s.openMarginalia)
  const setLastLocation = useHistoryStore((s) => s.setLastLocation)
  const marked = useMarkedSeifim(bundle)
  const { selected, open } = useSeifSelection(bundle)

  // The units the pill steps through: the Mishna Berura is read by Orach Chaim's seifim.
  const units = isMb ? (bundle.base ?? EMPTY_UNITS) : bundle.seifim
  const seifim = useMemo(() => units.map((u) => u.n), [units])
  const english = enabled.has(ENGLISH)
  const hasEnglish = useMemo(() => bundle.seifim.some((u) => u.en), [bundle.seifim])

  const layerWorks = useMemo(
    () => WORK_ORDER.filter((w) => bundle.commentary[w]?.length),
    [bundle.commentary],
  )
  const groups = useMemo(() => {
    const map = new Map<number, CommentGroup<Comment>[]>()
    for (const n of seifim) map.set(n, groupComments(bundle.commentary, n, WORK_ORDER, enabled, workColor))
    return map
  }, [bundle.commentary, seifim, enabled])
  const bySeif = useMemo(() => {
    const map = new Map<number, Unit[]>()
    if (isMb) for (const sk of bundle.seifim) map.set(sk.saSeif ?? 0, [...(map.get(sk.saSeif ?? 0) ?? []), sk])
    return map
  }, [bundle.seifim, isMb])

  // Seifim whose marginalia were toggled away from the default (open all / closed).
  const [toggled, setToggled] = useState<ReadonlySet<number>>(new Set())
  const toggleMarginalia = useCallback(
    (n: number) =>
      setToggled((t) => {
        const next = new Set(t)
        if (!next.delete(n)) next.add(n)
        return next
      }),
    [],
  )

  const [current, setCurrent] = useState(initialSeif ?? seifim[0] ?? 1)
  const [gridOpen, setGridOpen] = useState(false)

  useEffect(() => {
    setLastLocation({ sefer, siman, seif: current })
  }, [sefer, siman, current, setLastLocation])

  const scrollToSeif = useCallback(
    (n: number) => {
      setCurrent(n)
      scrollToKeys(['body', `seif:${n}`])
    },
    [scrollToKeys],
  )

  // ?seif= / ?sk=: once laid out, scroll there (retrying while layout settles).
  useEffect(() => {
    const skSeif = initialSk ? bundle.seifim.find((u) => u.n === initialSk)?.saSeif : undefined
    const keys = skSeif
      ? ['body', `seif:${skSeif}`, `sk:${initialSk}`]
      : initialSeif && initialSeif > 1
        ? ['body', `seif:${initialSeif}`]
        : undefined
    if (!keys) return
    if (skSeif) setCurrent(skSeif)
    // Retry until the seif is laid out, then once more as the text above it settles.
    let tries = 0
    let settled = false
    const timer = setInterval(() => {
      tries++
      // Opening at a seif jumps there; stepping between seifim animates.
      if (scrollToKeys(keys, 0, 12, false)) {
        if (settled) clearInterval(timer)
        settled = true
      }
      if (tries > 20) clearInterval(timer)
    }, 200)
    return () => clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per siman
  }, [])

  const reading = useRef(current)
  const onScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = e.nativeEvent.contentOffset.y + READING_LINE
      let found = seifim[0]
      for (const n of seifim) {
        const at = positionOf(['body', `seif:${n}`])
        if (at === undefined || at > y) break
        found = n
      }
      if (found !== undefined && found !== reading.current) {
        reading.current = found
        setCurrent(found)
      }
    },
    [seifim, positionOf],
  )

  const goSiman = useCallback(
    (n: number) => {
      sheet.dismiss()
      router.replace(simanHref(sefer, n))
    },
    [router, sefer, sheet],
  )
  const pickSiman = useCallback(() => {
    setGridOpen(false)
    sheet.show({ title: seferName(sefer), content: <SimanPicker sefer={sefer} siman={siman} onPick={goSiman} /> })
  }, [sheet, sefer, siman, goSiman])

  const index = seifim.indexOf(current)
  const prevSiman = adjacentSiman(sefer, siman, -1)
  const nextSiman = adjacentSiman(sefer, siman, 1)
  const onNext =
    index >= 0 && index < seifim.length - 1
      ? () => scrollToSeif(seifim[index + 1])
      : nextSiman
        ? () => router.replace(simanHref(sefer, nextSiman))
        : undefined
  const onPrevious =
    index > 0
      ? () => scrollToSeif(seifim[index - 1])
      : prevSiman
        ? () => router.replace(simanHref(sefer, prevSiman))
        : undefined

  const onOpenSeif = useCallback((n: number) => open({ seif: n }), [open])
  const onPressSk = useCallback(
    (n: number, sk: number) => scrollToKeys(['body', `seif:${n}`, `sk:${sk}`]),
    [scrollToKeys],
  )

  return (
    // height 0 + grow: fill what the header leaves, so the pill sits at the bottom of the screen.
    <Stack grow height={0}>
      <ScrollStack
        scrollRef={scrollRef}
        padding="md"
        gap="md"
        onScroll={onScroll}
        scrollEventThrottle={64}
      >
        {hasEnglish || layerWorks.length ? (
          <ChipScroller rtl gap="xs">
            {hasEnglish ? (
              <LayerChip label="English" selected={english} onPress={() => toggleWork(sefer, ENGLISH)} />
            ) : null}
            {layerWorks.map((w) => (
              <LayerChip
                key={w}
                label={worksById[w]?.abbr ?? w}
                color={typography.neutral ?? workColor(w)}
                selected={enabled.has(w)}
                onPress={() => toggleWork(sefer, w)}
              />
            ))}
          </ChipScroller>
        ) : null}
        <Touchable accessibilityRole="button" accessibilityLabel="Choose a siman" onPress={pickSiman}>
          <Stack gap="xs">
            <Stack direction="row" justify="end">
              <Text variant="titleLarge" bold>
                {`סימן ${formatGematriya(siman)}`}
              </Text>
            </Stack>
            {bundle.title ? (
              <Text content secondary color={SemanticColor.TextSecondary}>
                {bundle.title}
              </Text>
            ) : null}
          </Stack>
        </Touchable>
        <Stack onLayout={(e) => register('body', e.nativeEvent.layout.y)}>
          {units.map((u) => {
            const blockProps = {
              sefer,
              siman,
              groups: groups.get(u.n) ?? NO_GROUPS,
              marginaliaOpen: openAll !== toggled.has(u.n),
              onToggleMarginalia: toggleMarginalia,
              onOpenSeif,
              english,
              marked: marked.has(u.n),
              selected: selected === u.n,
              typography,
              register,
            }
            return isMb ? (
              <MbSeifBlock
                key={u.n}
                base={u}
                seifimKatanim={bySeif.get(u.n) ?? EMPTY_UNITS}
                onPressSk={onPressSk}
                {...blockProps}
              />
            ) : (
              <SeifBlock key={u.n} unit={u} enabled={enabled} comments={comments} {...blockProps} />
            )
          })}
        </Stack>
        {/* Room to scroll the last seif clear of the pill. */}
        <Stack height={120} />
      </ScrollStack>
      <Stack position="absolute" bottom="lg" left="none" right="none" align="center">
        <SimanPill
          siman={siman}
          seif={current}
          seifim={seifim}
          marked={marked}
          gridOpen={gridOpen}
          onToggleGrid={() => setGridOpen((o) => !o)}
          onPickSiman={pickSiman}
          onSeif={(n) => {
            setGridOpen(false)
            scrollToSeif(n)
          }}
          onPrevious={onPrevious}
          onNext={onNext}
        />
      </Stack>
    </Stack>
  )
}
