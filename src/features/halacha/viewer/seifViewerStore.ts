import { create } from 'zustand'

import { useHistoryStore } from '../../history/store/historyStore'
import type { SimanBundle } from '../content/types'

/** What was tapped in the reader, for the page of the seif it was tapped in. */
export interface SeifFocus {
  seif: number
  /** The `commentKey`s on the tapped dibur hamaschil (several works can share one). */
  keys?: string[]
  /** Mishna Berura: the seif katan that was tapped, pinned on top. */
  sk?: number
}

interface SeifViewerState {
  bundle?: SimanBundle
  /** The seifim it pages between: the siman's (Orach Chaim's, for the Mishna Berura). */
  seifim: number[]
  /** Index into `seifim` of the page showing. */
  index: number
  focus?: SeifFocus
  /** The note editor is open on the page showing (the header's note button opens it). */
  noteOpen: boolean
  setNoteOpen: (open: boolean) => void
  open: (bundle: SimanBundle, seifim: number[], focus: SeifFocus) => void
  setIndex: (index: number) => void
  close: () => void
}

const remember = (bundle: SimanBundle | undefined, seif: number | undefined) => {
  if (bundle && seif !== undefined)
    useHistoryStore.getState().setLastLocation({ sefer: bundle.sefer, siman: bundle.siman, seif })
}

/**
 * Which seif the phone's seif viewer is on. Not persisted. The sheet's header
 * (the pager pill, the bookmark) is drawn by `BottomSheetModal` outside the
 * sheet's content and captured when shown, so header and pages share the
 * page through this store, as the mishna app's `mishnaDetailStore` does.
 */
export const useSeifViewerStore = create<SeifViewerState>()((set, get) => ({
  seifim: [],
  index: 0,
  noteOpen: false,
  setNoteOpen: (noteOpen) => set({ noteOpen }),
  open: (bundle, seifim, focus) => {
    const index = Math.max(0, seifim.indexOf(focus.seif))
    set({ bundle, seifim, index, focus, noteOpen: false })
    remember(bundle, seifim[index])
  },
  setIndex: (index) => {
    const { bundle, seifim } = get()
    if (index < 0 || index >= seifim.length) return
    set({ index, noteOpen: false })
    remember(bundle, seifim[index])
  },
  close: () => set({ bundle: undefined, focus: undefined, noteOpen: false }),
}))
