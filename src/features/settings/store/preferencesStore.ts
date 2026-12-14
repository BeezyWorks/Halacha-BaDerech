import {
  type ContentSelection,
  ContentSize,
  type LatinTypeface,
  Leading,
  type ThemeMode,
  Typeface,
  contentSizeValue,
  defaultContentSelection,
  leadingValue,
} from '@beezyworks/design'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import { zustandStorage } from '@/lib/storage/zustandStorage'

/** Reading size in px and line-height multiplier (`lineHeight = fontSize × leading`), for
 * Hebrew and English alike. */
export const FONT_SIZE_MIN = 16
export const FONT_SIZE_MAX = 40
export const LEADING_MIN = 1.3
export const LEADING_MAX = 3
const DEFAULT_FONT_SIZE = contentSizeValue[ContentSize.Normal]
const DEFAULT_LEADING = 1 + leadingValue[Leading.OneAndAHalf]
const DEFAULT_ENGLISH_SIZE = 17
const DEFAULT_ENGLISH_LEADING = 1.5

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
const tenth = (n: number) => Math.round(n * 10) / 10

/** The works one chelek can be read in; the reader remembers which was used last. */
export type ChelekWork = 'sa' | 'mb' | 'ahs'

/**
 * The theme, as in Siddur: either one mode always, or following the device —
 * then with the user's pick for its light mode (light/sepia) and its dark mode
 * (dark/black).
 */
export interface ThemePreference {
  matchSystem: boolean
  /** The mode when not matching the system. */
  mode: ThemeMode
  light: 'light' | 'sepia'
  dark: 'dark' | 'black'
}

interface PreferencesState {
  theme: ThemePreference
  /** Hebrew reading typeface/size/leading (and the Latin face), in the design system's vocabulary. */
  content: ContentSelection & { size: number; leading: number }
  /** The face of the Rema and the nosei keilim when they are not in ktav Rashi (see commentaryStore.remaInRashi). */
  commentaryTypeface: Typeface
  /** English: its own size and line height. */
  english: { size: number; leading: number }
  /** Open every seif's nosei keilim under it, instead of one tap each. */
  openMarginalia: boolean
  /** Color each nosei keilim's letters and spans in its own color. */
  colorLetters: boolean
  /** Show nikud where the text has it (the Kitzur). */
  nikud: boolean
  /** The chelek tile last selected on Home. */
  homeShelf: string
  /** The work each chelek was last read in. */
  workFor: Record<string, ChelekWork>
  /** Share of the seif panel the pinned seif may take before it scrolls. */
  seifPaneRatio: number

  setTheme: (patch: Partial<ThemePreference>) => void
  setTypeface: (value: Typeface) => void
  setLatinTypeface: (value: LatinTypeface) => void
  setContentSize: (value: number) => void
  setLeading: (value: number) => void
  setCommentaryTypeface: (value: Typeface) => void
  setEnglishSize: (value: number) => void
  setEnglishLeading: (value: number) => void
  setOpenMarginalia: (value: boolean) => void
  setColorLetters: (value: boolean) => void
  setNikud: (value: boolean) => void
  setHomeShelf: (value: string) => void
  setWorkFor: (chelek: string, work: ChelekWork) => void
  setSeifPaneRatio: (ratio: number) => void
}

/** Version 1 stored `colorScheme: 'system' | 'light' | 'sepia' | 'dark'`. */
function migrate(persisted: unknown, version: number) {
  const state = (persisted ?? {}) as Record<string, unknown>
  if (version < 2) {
    const scheme = state.colorScheme
    state.theme = {
      matchSystem: scheme === undefined || scheme === 'system',
      mode: scheme === 'sepia' || scheme === 'dark' ? scheme : 'light',
      light: scheme === 'sepia' ? 'sepia' : 'light',
      dark: 'dark',
    } satisfies ThemePreference
    delete state.colorScheme
    delete state.navRailCollapsed
  }
  return state
}

export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      theme: { matchSystem: true, mode: 'light', light: 'light', dark: 'dark' },
      content: {
        ...defaultContentSelection,
        size: DEFAULT_FONT_SIZE,
        leading: DEFAULT_LEADING,
      },
      commentaryTypeface: Typeface.FrankRuhlLibre,
      english: { size: DEFAULT_ENGLISH_SIZE, leading: DEFAULT_ENGLISH_LEADING },
      openMarginalia: false,
      colorLetters: true,
      nikud: true,
      homeShelf: 'oc',
      workFor: {},
      seifPaneRatio: 0.35,

      setTheme: (patch) => set((s) => ({ theme: { ...s.theme, ...patch } })),
      setTypeface: (typeface) => set((s) => ({ content: { ...s.content, typeface } })),
      setLatinTypeface: (latinTypeface) => set((s) => ({ content: { ...s.content, latinTypeface } })),
      setContentSize: (size) =>
        set((s) => ({ content: { ...s.content, size: clamp(size, FONT_SIZE_MIN, FONT_SIZE_MAX) } })),
      setLeading: (leading) =>
        set((s) => ({
          content: { ...s.content, leading: clamp(tenth(leading), LEADING_MIN, LEADING_MAX) },
        })),
      setCommentaryTypeface: (commentaryTypeface) => set({ commentaryTypeface }),
      setEnglishSize: (size) =>
        set((s) => ({ english: { ...s.english, size: clamp(size, FONT_SIZE_MIN - 4, FONT_SIZE_MAX) } })),
      setEnglishLeading: (leading) =>
        set((s) => ({
          english: { ...s.english, leading: clamp(tenth(leading), LEADING_MIN, LEADING_MAX) },
        })),
      setOpenMarginalia: (openMarginalia) => set({ openMarginalia }),
      setColorLetters: (colorLetters) => set({ colorLetters }),
      setNikud: (nikud) => set({ nikud }),
      setHomeShelf: (homeShelf) => set({ homeShelf }),
      setWorkFor: (chelek, work) => set((s) => ({ workFor: { ...s.workFor, [chelek]: work } })),
      setSeifPaneRatio: (seifPaneRatio) => set({ seifPaneRatio }),
    }),
    {
      name: 'halacha-preferences',
      storage: zustandStorage,
      version: 2,
      migrate: migrate as never,
    },
  ),
)

/** The concrete mode to draw, given the device's appearance. */
export const resolveTheme = (theme: ThemePreference, device: 'light' | 'dark' | null | undefined): ThemeMode =>
  theme.matchSystem ? (device === 'dark' ? theme.dark : theme.light) : theme.mode
