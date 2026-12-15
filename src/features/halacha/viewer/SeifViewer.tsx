import {
  KeyboardAvoider,
  PagerPill,
  RtlScope,
  Stack,
  ViewPager,
  formatGematriya,
} from '@beezyworks/design'
import React, { useMemo } from 'react'

import { GlassPill } from '@/components/GlassPill'
import { BookmarkButton } from '../../bookmarks/components/BookmarkButton'
import { NotesButton } from '../../notes/components/NotesButton'
import { SeifNoteBar } from '../../notes/components/SeifNoteBar'
import { seifNoteOf, useNotesStore } from '../../notes/store/notesStore'
import { ShareButton } from '../../share/ShareButton'
import { BiurHalachaPanel } from '../components/BiurHalachaPanel'
import { SeifPanel } from '../components/SeifPanel'
import type { SimanBundle } from '../content/types'
import { type SeifFocus, useSeifViewerStore } from './seifViewerStore'

/** Room under a page's last comment for the floating note bar. */
const NOTE_BAR_ROOM = 96

/**
 * One seif: its text pinned over its nosei keilim (the Biur Halacha, in the
 * Mishna Berura), and its note floating at the bottom when it has one or the
 * header's note button opened the editor (`current`: the page showing).
 */
function SeifPage({
  bundle,
  seif,
  focus,
  current,
}: {
  bundle: SimanBundle
  seif: number
  focus?: SeifFocus
  current: boolean
}) {
  const location = useMemo(
    () => ({ sefer: bundle.sefer, siman: bundle.siman, seif }),
    [bundle.sefer, bundle.siman, seif],
  )
  const noteOpen = useSeifViewerStore((s) => s.noteOpen)
  const setNoteOpen = useSeifViewerStore((s) => s.setNoteOpen)
  const hasNote = useNotesStore((s) => !!seifNoteOf(s.notes, location))
  // Room under the last comment only while something floats over it.
  const inset = hasNote || (current && noteOpen) ? NOTE_BAR_ROOM : undefined
  return (
    // The pager pages right to left; each page lays out as the reader does.
    <RtlScope rtl={false}>
      <Stack fill>
        {bundle.sefer === 'mb' ? (
          <BiurHalachaPanel bundle={bundle} seif={seif} sk={focus?.sk} bottomInset={inset} />
        ) : (
          <SeifPanel bundle={bundle} seif={seif} focus={focus?.keys} bottomInset={inset} />
        )}
        <SeifNoteBar
          location={location}
          showAdd={false}
          editing={current && noteOpen}
          onEditingChange={setNoteOpen}
        />
      </Stack>
    </RtlScope>
  )
}

/**
 * The seif viewer, the phone's way into the nosei keilim: a seif at a time,
 * swiping (or the header's arrows) to the next or previous seif of the siman,
 * as the mishna app pages between mishnayot. Only the page showing and its
 * neighbours render.
 */
export function SeifViewer() {
  const bundle = useSeifViewerStore((s) => s.bundle)
  const seifim = useSeifViewerStore((s) => s.seifim)
  const index = useSeifViewerStore((s) => s.index)
  const focus = useSeifViewerStore((s) => s.focus)
  const setIndex = useSeifViewerStore((s) => s.setIndex)
  if (!bundle) return null
  return (
    <RtlScope>
      <KeyboardAvoider>
        <Stack fill>
          <ViewPager initialPage={index} page={index} onPageSelected={setIndex}>
            {seifim.map((n, i) =>
              Math.abs(i - index) <= 1 ? (
                <SeifPage
                  key={n}
                  bundle={bundle}
                  seif={n}
                  focus={focus?.seif === n ? focus : undefined}
                  current={i === index}
                />
              ) : (
                <Stack key={n} fill />
              ),
            )}
          </ViewPager>
        </Stack>
      </KeyboardAvoider>
    </RtlScope>
  )
}

/** The sheet's title: "סעיף ג" between the previous and next seif. */
export function SeifViewerTitle() {
  const seifim = useSeifViewerStore((s) => s.seifim)
  const index = useSeifViewerStore((s) => s.index)
  const setIndex = useSeifViewerStore((s) => s.setIndex)
  const seif = seifim[index]
  if (seif === undefined) return null
  return (
    <RtlScope>
      <PagerPill
        glass={false}
        titleRtl
        title={`סעיף ${formatGematriya(seif)}`}
        previousLabel="Previous seif"
        nextLabel="Next seif"
        onPrevious={index > 0 ? () => setIndex(index - 1) : undefined}
        onNext={index < seifim.length - 1 ? () => setIndex(index + 1) : undefined}
      />
    </RtlScope>
  )
}

/** The note, bookmark and share of the seif the viewer is on, in one glass pill as on the tablet page. */
export function SeifViewerActions() {
  const bundle = useSeifViewerStore((s) => s.bundle)
  const seif = useSeifViewerStore((s) => s.seifim[s.index])
  const setNoteOpen = useSeifViewerStore((s) => s.setNoteOpen)
  if (!bundle || seif === undefined) return null
  const location = { sefer: bundle.sefer, siman: bundle.siman, seif }
  return (
    <GlassPill>
      <NotesButton glass location={location} onPress={() => setNoteOpen(true)} />
      <BookmarkButton glass location={location} />
      <ShareButton glass overlay location={location} />
    </GlassPill>
  )
}
