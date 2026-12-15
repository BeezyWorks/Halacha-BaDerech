import type { IconName } from '@beezyworks/design'

import type { ChelekWork } from '../settings/store/preferencesStore'
import { isCovered } from './coverage'
import hilchosData from './data/hilchos.json'
import { KITZUR_LINKS } from './data/kitzurLinks'
import { KITZUR_SECTIONS } from './data/kitzurSections'

/** A shelf on Home: a Shulchan Aruch chelek, or the Kitzur. */
export interface Shelf {
  id: string
  name: string
  short: string
  icon: IconName
}

export const SHELVES: readonly Shelf[] = [
  { id: 'oc', name: 'אורח חיים', short: 'או״ח', icon: 'sunrise' },
  { id: 'yd', name: 'יורה דעה', short: 'יו״ד', icon: 'cooking-pot' },
  { id: 'eh', name: 'אבן העזר', short: 'אה״ע', icon: 'rings' },
  { id: 'cm', name: 'חושן משפט', short: 'חו״מ', icon: 'scale' },
  { id: 'kitzur', name: 'קיצור', short: 'קיצור', icon: 'book-text' },
]

/** A section of a chelek ("הלכות שבת", simanim 242-344). */
export interface Hilchos {
  title: string
  from: number
  to: number
}

const HILCHOS: Record<string, Hilchos[]> = {
  ...(hilchosData as Record<string, Hilchos[]>),
  kitzur: KITZUR_SECTIONS,
}

/** The chelek a sefer belongs to: the Mishna Berura and the Aruch HaShulchan follow the Shulchan Aruch's simanim. */
export function chelekOf(sefer: string): string {
  if (sefer === 'mb') return 'oc'
  if (sefer.startsWith('ahs-')) return sefer.slice(4)
  return sefer
}

/** Which work a sefer is, within its chelek. */
export function workOf(sefer: string): ChelekWork | 'kitzur' {
  if (sefer === 'mb') return 'mb'
  if (sefer.startsWith('ahs-')) return 'ahs'
  if (sefer === 'kitzur') return 'kitzur'
  return 'sa'
}

export const WORK_LABEL: Record<ChelekWork, string> = { sa: 'שו״ע', mb: 'מ״ב', ahs: 'ערוה״ש' }

/** The sefer id of a chelek in a work. */
export function seferFor(chelek: string, work: ChelekWork): string {
  if (work === 'mb') return 'mb'
  if (work === 'ahs') return `ahs-${chelek}`
  return chelek
}

/** The works a chelek can be read in, in the order the reader's switch shows them. */
export function worksOf(chelek: string): ChelekWork[] {
  if (chelek === 'oc') return ['sa', 'mb', 'ahs']
  if (chelek === 'yd' || chelek === 'eh' || chelek === 'cm') return ['sa', 'ahs']
  return []
}

/** The works that have this siman of the chelek. */
export const worksWithSiman = (chelek: string, siman: number) =>
  worksOf(chelek).filter((w) => isCovered(seferFor(chelek, w), siman))

/** Where a siman of a chelek opens: the work last used there, if it has the siman; else the Shulchan Aruch. */
export function openSefer(
  chelek: string,
  preferred: ChelekWork | undefined,
  siman: number,
): string {
  if (chelek === 'kitzur') return 'kitzur'
  const work = preferred && isCovered(seferFor(chelek, preferred), siman) ? preferred : 'sa'
  return seferFor(chelek, work)
}

/** A chelek's hilchos; the Kitzur's are its areas of halacha (`kitzurSections`). */
export const hilchosOf = (chelek: string): Hilchos[] => HILCHOS[chelek] ?? []

/** The hilchos a siman of a chelek falls in (the first, where two share a siman). */
export const hilchosAt = (chelek: string, siman: number): Hilchos | undefined =>
  hilchosOf(chelek).find((h) => siman >= h.from && siman <= h.to)

/** "הלכות שבת" → "שבת"; titles without the prefix stay as they are. */
export const shortHilchos = (title: string) => title.replace(/^הלכות\s+/, '')

/** The Kitzur's simanim on a section, if it has a clear counterpart there. */
export const kitzurFor = (chelek: string, title: string): [number, number][] | undefined =>
  KITZUR_LINKS[chelek]?.[title]
