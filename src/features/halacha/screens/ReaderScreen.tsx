import {
  ChipScroller,
  EmptyState,
  GlassBackButton,
  Screen,
  ScrollStack,
  SemanticColor,
  Stack,
  Text,
  Touchable,
  formatGematriya,
  useScreenBottomInset,
} from '@beezyworks/design'
import { useLocalSearchParams, useRouter } from 'expo-router'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native'

import { simanHref } from '@/lib/navigation/hrefs'
import { useHistoryStore } from '../../history/store/historyStore'
import { groupComments } from '../../reader/engine/commentary'
import { commentKey } from '../../reader/engine/segments'
import type { CommentGroup } from '../../reader/engine/types'
import { useScrollRegistry } from '../../reader/hooks/useScrollRegistry'
import { useCommentaryStore } from '../../settings/store/commentaryStore'
import { type ChelekWork, usePreferencesStore } from '../../settings/store/preferencesStore'
import { useSheet } from '../../sheet/SheetRoot'
import { WORK_ORDER, workColor } from '../colors'
import type { Comment, SimanBundle } from '../content/types'
import { adjacentSiman } from '../coverage'
import { workAbbr } from '../data/catalog'
import { useMarkedSeifim } from '../hooks/useSeifReaderEffects'
import { useSeifSelection } from '../hooks/useSeifSelection'
import { useReaderSiman } from '../hooks/useSiman'
import { useWorkSettings } from '../hooks/useWorkSettings'
import { LayerChip } from '../reader/LayerChip'
import { SeifBlock } from '../reader/SeifBlocks'
import { LoadError } from '../reader/LoadError'
import { NextSiman } from '../reader/NextSiman'
import { SimanPicker } from '../reader/SimanPicker'
import { SimanPill } from '../reader/SimanPill'
import { ReaderMenu } from '../reader/ReaderMenu'
import { WorkSwitch } from '../reader/WorkSwitch'
import { useTypography } from '../reader/useTypography'
import { seferName } from '../types'
import { chelekOf, seferFor, workOf, worksOf, worksWithSiman } from '../works'

/** The English layer is toggled like a nosei keilim, stored with them per sefer. */
export const ENGLISH = 'english'

/** How far below the top of the view a seif must start to count as the one being read. */
const READING_LINE = 120

const NO_GROUPS: CommentGroup<Comment>[] = []

/** One siman in one work: the header (back, work switch, appearance), its layers and title, its seifim, and the pill. */
export function ReaderScreen() {
  const params = useLocalSearchParams<{
    sefer: string
    siman: string
    seif?: string
    sk?: string
  }>()
  const sefer = params.sefer
  const siman = Number(params.siman)
  // On Orach Chaim the Mishna Berura is read as more nosei keilim of the Shulchan Aruch.
  const loaded = useReaderSiman(sefer, siman)
  // While another work's text loads, keep showing the one on screen: switching works swaps the
  // text in place instead of blanking the page.
  const shown = useRef(loaded)
  if (loaded.status !== 'loading') shown.current = loaded
  const state =
    loaded.status === 'loading' && shown.current.status !== 'error' ? shown.current : loaded
  const router = useRouter()
  const chelek = chelekOf(sefer)
  const work = workOf(sefer)
  const setWorkFor = usePreferencesStore((s) => s.setWorkFor)

  useEffect(() => {
    if (work !== 'kitzur') setWorkFor(chelek, work)
  }, [chelek, work, setWorkFor])

  // Arriving at the Mishna Berura (an old link, a bookmark): make sure its comments are shown.
  useEffect(() => {
    if (sefer !== 'mb') return
    const s = useCommentaryStore.getState()
    const on = s.enabledWorks.oc
    if (on && !on.includes('mb')) s.toggleWork('oc', 'mb')
  }, [sefer])

  const back = useCallback(
    () => (router.canGoBack() ? router.back() : router.replace('/')),
    [router],
  )

  // The Mishna Berura is among the nosei keilim, so the switch is between the Shulchan Aruch and the Aruch HaShulchan.
  const works = useMemo(() => worksOf(chelek).filter((w) => w !== 'mb'), [chelek])
  const available = useMemo(() => new Set(worksWithSiman(chelek, siman)), [chelek, siman])

  return (
    <Screen width="reader" edgeToEdge>
      <Stack direction="row" align="center" gap="sm" paddingHorizontal="md" paddingVertical="sm">
        <GlassBackButton inline accessibilityLabel="Back" onPress={back} />
        <Stack grow width={0} align="center">
          {works.length > 1 && work !== 'kitzur' ? (
            <WorkSwitch
              works={works}
              available={available}
              value={work === 'mb' ? 'sa' : work}
              onChange={(w: ChelekWork) => {
                setWorkFor(chelek, w)
                // The same siman in another work: change the route's params rather than navigate.
                router.setParams({ sefer: seferFor(chelek, w), seif: undefined, sk: undefined })
              }}
            />
          ) : (
            <Text variant="headline" numberOfLines={1}>
              {seferName(sefer)}
            </Text>
          )}
        </Stack>
        <ReaderMenu sefer={sefer} siman={siman} bookmark />
      </Stack>
      {state.status === 'ready' ? (
        <SimanBody
          key={`${state.bundle.sefer}/${state.bundle.siman}`}
          sefer={sefer}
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
      ) : state.status === 'error' ? (
        <LoadError onRetry={state.retry} />
      ) : null}
    </Screen>
  )
}

function SimanBody({
  sefer: routeSefer,
  bundle,
  initialSeif,
  initialSk,
}: {
  /** The route's sefer (`mb` when opened as the Mishna Berura): where history and the siman picker go. */
  sefer: string
  bundle: SimanBundle
  initialSeif?: number
  initialSk?: number
}) {
  const { sefer, siman } = bundle
  const router = useRouter()
  const sheet = useSheet()
  const { scrollRef, register, scrollToKeys, positionOf } = useScrollRegistry()
  const { enabled, comments } = useWorkSettings(bundle)
  const toggleWork = useCommentaryStore((s) => s.toggleWork)
  const typography = useTypography()
  const bottomInset = useScreenBottomInset()
  const setLastLocation = useHistoryStore((s) => s.setLastLocation)
  const marked = useMarkedSeifim(bundle)

  const units = bundle.seifim
  const seifim = useMemo(() => units.map((u) => u.n), [units])
  const english = enabled.has(ENGLISH)
  const hasEnglish = useMemo(() => bundle.seifim.some((u) => u.en), [bundle.seifim])

  const layerWorks = useMemo(
    () => WORK_ORDER.filter((w) => bundle.commentary[w]?.length),
    [bundle.commentary],
  )
  const groups = useMemo(() => {
    const map = new Map<number, CommentGroup<Comment>[]>()
    for (const n of seifim)
      map.set(n, groupComments(bundle.commentary, n, WORK_ORDER, enabled, workColor))
    return map
  }, [bundle.commentary, seifim, enabled])

  const [current, setCurrent] = useState(initialSeif ?? seifim[0] ?? 1)
  const [gridOpen, setGridOpen] = useState(false)

  useEffect(() => {
    setLastLocation({ sefer: routeSefer, siman, seif: current })
  }, [routeSefer, siman, current, setLastLocation])

  const scrollToSeif = useCallback(
    (n: number) => {
      setCurrent(n)
      scrollToKeys(['body', `seif:${n}`])
    },
    [scrollToKeys],
  )
  // Closing the seif viewer leaves the reader at the seif it was paged to.
  const { selected, open } = useSeifSelection(bundle, seifim, scrollToSeif)

  // ?seif= / ?sk= (a seif katan of the MB, opened in the seif viewer): once laid out, scroll there
  // (retrying while layout settles).
  useEffect(() => {
    const sk = initialSk ? bundle.commentary.mb?.find((c) => c.sk === initialSk) : undefined
    const seif = sk?.seif ?? initialSeif
    if (!seif || (seif <= 1 && !sk)) return
    const keys = ['body', `seif:${seif}`]
    setCurrent(seif)
    if (sk) open({ seif, keys: [commentKey('mb', sk.seif, sk.sk)] })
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
      router.replace(simanHref(routeSefer, n))
    },
    [router, routeSefer, sheet],
  )
  const pickSiman = useCallback(() => {
    setGridOpen(false)
    sheet.show({
      title: seferName(routeSefer),
      scroll: false,
      content: <SimanPicker sefer={routeSefer} siman={siman} onPick={goSiman} />,
    })
  }, [sheet, routeSefer, siman, goSiman])

  const index = seifim.indexOf(current)
  const prevSiman = adjacentSiman(routeSefer, siman, -1)
  const nextSiman = adjacentSiman(routeSefer, siman, 1)
  const onNext =
    index >= 0 && index < seifim.length - 1
      ? () => scrollToSeif(seifim[index + 1])
      : nextSiman
        ? () => router.replace(simanHref(routeSefer, nextSiman))
        : undefined
  const onPrevious =
    index > 0
      ? () => scrollToSeif(seifim[index - 1])
      : prevSiman
        ? () => router.replace(simanHref(routeSefer, prevSiman))
        : undefined

  const onOpenSeif = useCallback((n: number, keys?: string[]) => open({ seif: n, keys }), [open])

  return (
    // height 0 + grow: fill what the header leaves, so the pill sits at the bottom of the screen.
    <Stack grow height={0}>
      {/* Outside the scroller, so the nosei keilim can be switched from anywhere in the siman. */}
      {hasEnglish || layerWorks.length ? (
        <Stack paddingHorizontal="md" paddingVertical="xs">
          <ChipScroller rtl gap="xs" padding="none">
            {hasEnglish ? (
              <LayerChip
                label="English"
                selected={english}
                onPress={() => toggleWork(sefer, ENGLISH)}
              />
            ) : null}
            {layerWorks.map((w) => (
              <LayerChip
                key={w}
                label={workAbbr(w)}
                color={workColor(w)}
                selected={enabled.has(w)}
                onPress={() => toggleWork(sefer, w)}
              />
            ))}
          </ChipScroller>
        </Stack>
      ) : null}
      <ScrollStack
        scrollRef={scrollRef}
        padding="md"
        gap="md"
        onScroll={onScroll}
        scrollEventThrottle={64}
      >
        <Touchable
          accessibilityRole="button"
          accessibilityLabel="Choose a siman"
          onPress={pickSiman}
        >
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
              onOpenSeif,
              english,
              marked: marked.has(u.n),
              selected: selected === u.n,
              typography,
              register,
            }
            return (
              <SeifBlock key={u.n} unit={u} enabled={enabled} comments={comments} {...blockProps} />
            )
          })}
        </Stack>
        <NextSiman sefer={routeSefer} siman={siman} />
        {/* Room to scroll the last seif clear of the pill. */}
        <Stack height={120} />
      </ScrollStack>
      <Stack
        position="absolute"
        bottom="lg"
        left="none"
        right="none"
        align="center"
        paddingBottom={bottomInset}
        pointerEvents="box-none"
      >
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
