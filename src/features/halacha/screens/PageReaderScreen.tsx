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
} from '@beezyworks/design'
import { useLocalSearchParams, useRouter } from 'expo-router'
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  useWindowDimensions,
} from 'react-native'

import { GlassPill } from '@/components/GlassPill'
import { simanHref } from '@/lib/navigation/hrefs'
import { useHistoryStore } from '../../history/store/historyStore'
import { UnitText } from '../../reader/components/UnitText'
import { indexComments } from '../../reader/engine/commentary'
import { commentKey } from '../../reader/engine/segments'
import type { SpanAnchor } from '../../reader/engine/types'
import { useScrollRegistry } from '../../reader/hooks/useScrollRegistry'
import { useCommentaryStore, useEnabledWorks } from '../../settings/store/commentaryStore'
import { type ChelekWork, usePreferencesStore } from '../../settings/store/preferencesStore'
import { useSheet } from '../../sheet/SheetRoot'
import { workColor } from '../colors'
import type { Comment } from '../content/types'
import { BookmarkButton } from '../../bookmarks/components/BookmarkButton'
import { NotesButton } from '../../notes/components/NotesButton'
import { adjacentSiman } from '../coverage'
import { useMarkedSeifim } from '../hooks/useSeifReaderEffects'
import { workAbbr } from '../data/catalog'
import { type Focus, PagePanel, type PanelMode, type PanelPlace } from '../page/PagePanel'
import type { PageData } from '../page/pageData'
import { type Panel, panelsFor, workOrder } from '../page/panels'
import { usePage } from '../page/usePage'
import { EnglishText } from '../reader/EnglishText'
import { LayerChip } from '../reader/LayerChip'
import { LoadError } from '../reader/LoadError'
import { NextSiman } from '../reader/NextSiman'
import { SimanPicker } from '../reader/SimanPicker'
import { SeifGrid, SimanPill } from '../reader/SimanPill'
import { ReaderMenu } from '../reader/ReaderMenu'
import { WorkSwitch } from '../reader/WorkSwitch'
import { useTypography } from '../reader/useTypography'
import { seifRuns, withoutNikud } from '../runs'
import { seferName } from '../types'
import { seifWords } from '../words'
import { chelekOf, seferFor, worksOf, worksWithSiman } from '../works'
import { ENGLISH } from './ReaderScreen'

/** Wide enough for panels beside the text, not only under it. */
const FLANKS_AT = 1000
/** How far below the top of the text a seif must start to count as the one being read. */
const READING_LINE = 120

/**
 * The reader on a tablet or a wide window: the text in the middle and the
 * nosei keilim around it in panels, like a printed page. The Mishna Berura and
 * the Biur Halacha are two more of them. Each panel scrolls on its own and
 * follows the seif being read; a marker in the text brings its comment up,
 * and a comment lights its dibur hamaschil in the text.
 */
export function PageReaderScreen() {
  const params = useLocalSearchParams<{
    sefer: string
    siman: string
    seif?: string
    sk?: string
  }>()
  const sefer = params.sefer
  const siman = Number(params.siman)
  const chelek = chelekOf(sefer)
  const router = useRouter()
  const loaded = usePage(chelek, siman)
  // Keep the page on screen while the next one loads.
  const shown = useRef(loaded)
  if (loaded.status !== 'loading') shown.current = loaded
  const state =
    loaded.status === 'loading' && shown.current.status !== 'error' ? shown.current : loaded
  const setWorkFor = usePreferencesStore((s) => s.setWorkFor)

  useEffect(() => {
    setWorkFor(chelek, sefer === 'mb' ? 'mb' : 'sa')
  }, [chelek, sefer, setWorkFor])

  // Arriving at the Mishna Berura: make sure its panel is open.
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
  // The Mishna Berura is a panel here, so the switch is between the Shulchan Aruch and the Aruch HaShulchan.
  const works = useMemo(() => worksOf(chelek).filter((w) => w !== 'mb'), [chelek])
  const available = useMemo(() => new Set(worksWithSiman(chelek, siman)), [chelek, siman])

  const header = (nav?: React.ReactNode, actions?: React.ReactNode) => (
    <Stack direction="row" align="center" gap="sm" paddingHorizontal="lg" paddingVertical="sm">
      <Stack grow width={0} direction="row" align="center" gap="sm">
        <GlassBackButton inline accessibilityLabel="Back" onPress={back} />
        {works.length > 1 ? (
          <WorkSwitch
            works={works}
            available={available}
            value="sa"
            onChange={(w: ChelekWork) => {
              setWorkFor(chelek, w)
              router.setParams({ sefer: seferFor(chelek, w), seif: undefined, sk: undefined })
            }}
          />
        ) : (
          <Text variant="headline" numberOfLines={1}>
            {seferName(chelek)}
          </Text>
        )}
      </Stack>
      {nav}
      <Stack grow width={0} direction="row" align="center" justify="end" gap="sm">
        {actions}
        <ReaderMenu sefer={sefer} siman={siman} />
      </Stack>
    </Stack>
  )

  return (
    <Screen width="full">
      {state.status === 'ready' ? (
        <PageBody
          key={`${chelek}/${siman}`}
          sefer={sefer}
          chelek={chelek}
          page={state.page}
          header={header}
          initialSeif={Number(params.seif) || undefined}
          initialSk={Number(params.sk) || undefined}
        />
      ) : (
        <>
          {header()}
          {state.status === 'missing' ? (
            <EmptyState
              icon="book-text"
              title="Not available"
              subtitle={`${seferName(chelek)} has no openly licensed text for this siman.`}
              actionLabel="Back"
              onAction={back}
            />
          ) : state.status === 'error' ? (
            <LoadError onRetry={state.retry} />
          ) : null}
        </>
      )}
    </Screen>
  )
}

function PageBody({
  sefer,
  chelek,
  page,
  header,
  initialSeif,
  initialSk,
}: {
  /** The route's sefer (`mb` when opened as the Mishna Berura): where history and the siman picker go. */
  sefer: string
  chelek: string
  page: PageData
  /** The screen's header, with this page's siman/seif pill and actions in it. */
  header: (nav?: React.ReactNode, actions?: React.ReactNode) => React.ReactNode
  initialSeif?: number
  initialSk?: number
}) {
  const { bundle, units, comments } = page
  const { siman } = bundle
  const router = useRouter()
  const sheet = useSheet()
  const { width, height } = useWindowDimensions()
  const typography = useTypography()
  const toggleWork = useCommentaryStore((s) => s.toggleWork)
  const enabledList = useEnabledWorks(chelek)
  const setLastLocation = useHistoryStore((s) => s.setLastLocation)
  const marked = useMarkedSeifim(bundle)
  const { scrollRef, register, scrollToKeys, positionOf } = useScrollRegistry()

  const index = useMemo(() => indexComments<Comment>(comments), [comments])
  // The works with text in this siman, in their chips' order (any the layout does not know, last).
  const present = useMemo(() => {
    const has = Object.keys(comments).filter((w) => comments[w]?.length)
    const order = workOrder(chelek)
    return [...order.filter((w) => has.includes(w)), ...has.filter((w) => !order.includes(w))]
  }, [comments, chelek])
  const enabled = useMemo(() => new Set(enabledList), [enabledList])
  const on = useMemo(() => new Set(present.filter((w) => enabled.has(w))), [present, enabled])
  const english = enabled.has(ENGLISH)
  const hasEnglish = useMemo(() => units.some((u) => u.en), [units])
  const flanks = width >= FLANKS_AT
  const layout = useMemo(() => panelsFor(chelek, on, flanks), [chelek, on, flanks])
  const bandHeight = Math.round(height * 0.4)

  const seifim = useMemo(() => units.map((u) => u.n), [units])
  const [current, setCurrent] = useState(initialSeif ?? seifim[0] ?? 1)
  const [focus, setFocus] = useState<Focus>()
  const [gridOpen, setGridOpen] = useState(false)
  const taps = useRef(0)
  // Panels maximized or minimized (one maximized at a time); the rest are normal.
  const [modes, setModes] = useState<Record<string, PanelMode>>({})
  const setMode = useCallback(
    (id: string, mode: PanelMode) =>
      setModes((m) => {
        const next: Record<string, PanelMode> = {}
        for (const [k, v] of Object.entries(m)) if (v !== 'max' || mode !== 'max') next[k] = v
        next[id] = mode
        return next
      }),
    [],
  )

  useEffect(() => {
    setLastLocation({ sefer, siman, seif: current })
  }, [sefer, siman, current, setLastLocation])

  // ?seif= / ?sk= (a seif katan of the MB): once laid out, scroll there.
  useEffect(() => {
    const sk = initialSk ? comments.mb?.find((c) => c.sk === initialSk) : undefined
    const seif = sk?.seif ?? initialSeif
    if (!seif || (seif <= 1 && !sk)) return
    setCurrent(seif)
    if (sk)
      setFocus({
        comments: [{ key: commentKey('mb', sk.seif, sk.sk), work: 'mb' }],
        seif: sk.seif,
        from: 'text',
        n: ++taps.current,
      })
    let tries = 0
    let settled = false
    const timer = setInterval(() => {
      tries++
      if (scrollToKeys(['body', `seif:${seif}`], 0, 12, false)) {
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

  const scrollToSeif = useCallback(
    (n: number) => {
      setGridOpen(false)
      setCurrent(n)
      scrollToKeys(['body', `seif:${n}`])
    },
    [scrollToKeys],
  )

  // A marker or words in the text: the comment of every work on them, each in its panel.
  const onPressSpans = useCallback(
    (seif: number, spans: SpanAnchor[]) =>
      setFocus({
        comments: spans.map((s) => ({ key: s.key, work: s.work })),
        seif,
        from: 'text',
        n: ++taps.current,
      }),
    [],
  )
  // A comment in a panel: its dibur hamaschil, in the text.
  const onPressComment = useCallback(
    (work: string, c: Comment) => {
      setFocus({
        comments: [{ key: commentKey(work, c.seif, c.sk), work }],
        seif: c.seif,
        from: 'panel',
        n: ++taps.current,
      })
      if (c.seif !== reading.current) scrollToKeys(['body', `seif:${c.seif}`], 0, 60)
    },
    [scrollToKeys],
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
    sheet.show({
      title: seferName(chelek),
      scroll: false,
      content: <SimanPicker sefer={chelek} siman={siman} onPick={goSiman} />,
    })
  }, [sheet, chelek, siman, goSiman])

  const at = seifim.indexOf(current)
  const prevSiman = adjacentSiman(chelek, siman, -1)
  const nextSiman = adjacentSiman(chelek, siman, 1)
  const onNext =
    at >= 0 && at < seifim.length - 1
      ? () => scrollToSeif(seifim[at + 1])
      : nextSiman
        ? () => router.replace(simanHref(sefer, nextSiman))
        : undefined
  const onPrevious =
    at > 0
      ? () => scrollToSeif(seifim[at - 1])
      : prevSiman
        ? () => router.replace(simanHref(sefer, prevSiman))
        : undefined

  const location = useMemo(
    () => ({ sefer: bundle.sefer, siman, seif: current }),
    [bundle.sefer, siman, current],
  )
  const maxed = Object.entries(modes).find(([, m]) => m === 'max')?.[0]
  // A maximized panel folds its neighbours: the other column beside the text, or the band's other columns.
  const modeOf = (p: Panel, place: PanelPlace): PanelMode => {
    const own = modes[p.id] ?? 'normal'
    if (own === 'max' || !maxed) return own
    const maxedInBand = maxed.startsWith('bottom')
    return (place === 'bottom') === maxedInBand ? 'min' : own
  }
  const panel = (p: Panel, place: PanelPlace) => (
    <PagePanel
      key={p.id}
      sefer={bundle.sefer}
      siman={siman}
      panel={p}
      comments={comments}
      follow={current}
      focus={focus}
      onPressComment={onPressComment}
      typography={typography}
      place={place}
      mode={modeOf(p, place)}
      onMode={(m) => setMode(p.id, m)}
    />
  )
  const flank = (p: Panel | undefined, place: PanelPlace) => {
    if (!p) return null
    const mode = modeOf(p, place)
    return (
      <Stack
        width={mode === 'min' ? undefined : mode === 'max' ? '50%' : '24%'}
        background={SemanticColor.SurfaceCard}
      >
        {panel(p, place)}
      </Stack>
    )
  }
  const band = layout.bottom.map((p) => ({ p, mode: modeOf(p, 'bottom') }))
  const bandOpen = band.some((b) => b.mode !== 'min')
  const bandMax = band.some((b) => b.mode === 'max')
  const alone = !layout.right && !layout.left

  const nav = (
    <SimanPill
      siman={siman}
      seif={current}
      seifim={seifim}
      marked={marked}
      gridOpen={gridOpen}
      gridElsewhere
      onToggleGrid={() => setGridOpen((o) => !o)}
      onPickSiman={pickSiman}
      onSeif={scrollToSeif}
      onPrevious={onPrevious}
      onNext={onNext}
    />
  )

  return (
    <Stack grow height={0}>
      {header(
        nav,
        // The current seif's own actions, together in one glass pill beside Appearance.
        <GlassPill>
          <NotesButton glass location={location} />
          <BookmarkButton glass location={location} />
        </GlassPill>,
      )}
      {hasEnglish || present.length ? (
        <Stack paddingHorizontal="lg" paddingTop="xs" paddingBottom="sm">
          <ChipScroller rtl gap="xs" padding="none">
            {hasEnglish ? (
              <LayerChip
                label="English"
                selected={english}
                onPress={() => toggleWork(chelek, ENGLISH)}
              />
            ) : null}
            {present.map((w) => (
              <LayerChip
                key={w}
                label={workAbbr(w)}
                color={workColor(w)}
                selected={on.has(w)}
                onPress={() => toggleWork(chelek, w)}
              />
            ))}
          </ChipScroller>
        </Stack>
      ) : null}
      {/* Hairlines between the panels: the gap shows the border color behind them. */}
      <Stack grow height={0} gap={1} background={SemanticColor.BorderDefault}>
        <Stack grow height={0} direction="rowReverse" gap={1}>
          {flank(layout.right, 'right')}
          <Stack grow width={0} background={SemanticColor.SurfaceBackground}>
            <ScrollStack
              scrollRef={scrollRef}
              padding="lg"
              gap="md"
              onScroll={onScroll}
              scrollEventThrottle={64}
            >
              <Stack
                gap="md"
                maxWidth={alone ? 820 : undefined}
                alignSelf={alone ? 'center' : undefined}
              >
                <Touchable
                  accessibilityRole="button"
                  accessibilityLabel="Choose a siman"
                  onPress={pickSiman}
                >
                  <Stack gap="xs">
                    <Stack direction="row" justify="end">
                      <Text variant="titleLarge" bold>{`סימן ${formatGematriya(siman)}`}</Text>
                    </Stack>
                    {bundle.title ? (
                      <Text content secondary color={SemanticColor.TextSecondary}>
                        {bundle.title}
                      </Text>
                    ) : null}
                  </Stack>
                </Touchable>
                <Stack onLayout={(e) => register('body', e.nativeEvent.layout.y)}>
                  {units.map((u) => (
                    <PageSeif
                      key={u.n}
                      sefer={bundle.sefer}
                      siman={siman}
                      unit={u}
                      on={on}
                      index={index}
                      english={english}
                      marked={marked.has(u.n)}
                      activeKeys={
                        focus?.seif === u.n ? focus.comments.map((c) => c.key) : undefined
                      }
                      onPressLabel={scrollToSeif}
                      onPressSpans={onPressSpans}
                      register={register}
                    />
                  ))}
                </Stack>
                <NextSiman sefer={sefer} siman={siman} />
                <Stack height={240} />
              </Stack>
            </ScrollStack>
          </Stack>
          {flank(layout.left, 'left')}
        </Stack>
        {band.length ? (
          <Stack
            height={bandMax ? Math.round(height * 0.7) : bandOpen ? bandHeight : undefined}
            direction="rowReverse"
            gap={1}
          >
            {band.map(({ p, mode }) => (
              <Stack
                key={p.id}
                grow={mode !== 'min'}
                width={mode === 'min' ? undefined : 0}
                background={SemanticColor.SurfaceCard}
              >
                {panel(p, 'bottom')}
              </Stack>
            ))}
          </Stack>
        ) : null}
        {gridOpen ? (
          <Stack
            position="absolute"
            top="sm"
            left="none"
            right="none"
            align="center"
            zIndex={10}
            paddingHorizontal="md"
          >
            <SeifGrid
              siman={siman}
              seif={current}
              seifim={seifim}
              marked={marked}
              onSeif={scrollToSeif}
            />
          </Stack>
        ) : null}
      </Stack>
    </Stack>
  )
}

/** One seif in the middle of the page: its letter (scrolls it to the top), its text with every shown work's markers. */
const PageSeif = React.memo(function PageSeif({
  sefer,
  siman,
  unit,
  on,
  index,
  english,
  marked,
  activeKeys,
  onPressLabel,
  onPressSpans,
  register,
}: {
  sefer: string
  siman: number
  unit: PageData['units'][number]
  on: ReadonlySet<string>
  index: ReadonlyMap<string, Comment>
  english: boolean
  marked: boolean
  activeKeys?: readonly string[]
  onPressLabel: (seif: number) => void
  onPressSpans: (seif: number, spans: SpanAnchor[]) => void
  register: (key: string, y: number) => void
}) {
  const typography = useTypography()
  const runs = useMemo(() => {
    const r = seifRuns(unit, on, index)
    return typography.nikud ? r : withoutNikud(r)
  }, [unit, on, index, typography])
  return (
    <Stack
      gap="sm"
      paddingVertical="md"
      paddingHorizontal="xs"
      borderTopWidth="hairline"
      borderColor={SemanticColor.BorderDefault}
      onLayout={(e) => register(`seif:${unit.n}`, e.nativeEvent.layout.y)}
    >
      <UnitText
        runs={runs}
        label={`${marked ? '• ' : ''}${formatGematriya(unit.n)}`}
        hagahInRashi={typography.rashi}
        hagahTypeface={typography.commentaryTypeface}
        onPressLabel={() => onPressLabel(unit.n)}
        onPressSpan={(span) => onPressSpans(unit.n, [span])}
        onPressSpans={(spans) => onPressSpans(unit.n, spans)}
        activeKeys={activeKeys}
        words={seifWords('page', sefer, siman, unit.n)}
      />
      {english && unit.en ? (
        <EnglishText text={unit.en} rule={SemanticColor.AccentPrimary} />
      ) : null}
    </Stack>
  )
})
