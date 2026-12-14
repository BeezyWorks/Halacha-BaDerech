import { HDate, gematriya } from '@hebcal/core'
import { arukhHaShulchanYomi, dirshuDafHalacha, kitzurShulchanAruch } from '@hebcal/learning'

import type { SeifLocation } from '@/features/halacha/types'

/** One of today's learning schedules: where it starts, and its range as printed. */
export interface YomiReading {
  id: 'aruchHaShulchan' | 'kitzur' | 'dafHalacha'
  /** The schedule's name, as learners say it. */
  name: string
  /** Its range, e.g. "או״ח תה:ד–יב". */
  range: string
  start: SeifLocation
  /** Mishna Berura: the seif katan it starts at (its Shulchan Aruch seif is known only once the siman loads). */
  sk?: number
}

const CHELEK: Record<string, { sefer: string; short: string }> = {
  'Orach Chaim': { sefer: 'oc', short: 'או״ח' },
  "Yoreh De'ah": { sefer: 'yd', short: 'יו״ד' },
  'Even HaEzer': { sefer: 'eh', short: 'אה״ע' },
  'Choshen Mishpat': { sefer: 'cm', short: 'חו״מ' },
}

/** Hebrew numeral without geresh/gershayim, as in a reference ("תה:ד"). */
const num = (n: number) => gematriya(n).replace(/[׳״]/g, '')

/** "405" or "405:4" (also "405.4") → siman and seif (seif 1 when absent). */
export function parsePoint(text: string): { siman: number; seif?: number } {
  const [siman, seif] = text.split(/[:.]/).map((x) => parseInt(x, 10))
  return seif ? { siman, seif } : { siman }
}

const point = (p: { siman: number; seif?: number }) =>
  p.seif ? `${num(p.siman)}:${num(p.seif)}` : num(p.siman)

/** "405:4" + "405:12" → "תה:ד–יב"; across simanim the end keeps its siman. */
export function formatRange(b: string, e?: string): string {
  const from = parsePoint(b)
  if (!e) return point(from)
  const to = parsePoint(e)
  if (to.siman === from.siman && to.seif) return `${point(from)}–${num(to.seif)}`
  return `${point(from)} – ${point(to)}`
}

/** "8.20-9.4" / "14.2-9" (Hebcal's Aruch HaShulchan Yomi ranges) → start and end points. */
export function splitAhsRange(v: string): [string, string] {
  const [b, e] = v.split('-')
  return [b, e.includes('.') ? e : `${b.split('.')[0]}.${e}`]
}

/** Today's three halacha schedules, from Hebcal (the source of truth for all of them). */
export function yomiFor(date: Date): YomiReading[] {
  const hd = new HDate(date)
  const out: YomiReading[] = []

  const ahs = arukhHaShulchanYomi(hd)
  const chelek = chelekOf(ahs?.k)
  if (ahs && chelek) {
    const [b, e] = splitAhsRange(ahs.v)
    const start = parsePoint(b)
    out.push({
      id: 'aruchHaShulchan',
      name: 'ערוך השולחן יומי',
      range: `${chelek.short} ${formatRange(b, e)}`,
      start: { sefer: `ahs-${chelek.sefer}`, siman: start.siman, seif: start.seif ?? 1 },
    })
  }

  const kitzur = kitzurShulchanAruch(hd)
  if (kitzur) {
    const start = parsePoint(kitzur.b)
    out.push({
      id: 'kitzur',
      name: 'קיצור יומי',
      range: formatRange(kitzur.b, kitzur.e),
      start: { sefer: 'kitzur', siman: start.siman, seif: start.seif ?? 1 },
    })
  }

  const daf = dirshuDafHalacha(hd)
  if (daf) {
    const start = parsePoint(daf.b)
    out.push({
      id: 'dafHalacha',
      name: 'דף היומי בהלכה',
      range: `מ״ב ${formatRange(daf.b, daf.e)}`,
      start: { sefer: 'mb', siman: start.siman, seif: 1 },
      ...(start.seif ? { sk: start.seif } : {}),
    })
  }
  return out
}

function chelekOf(k?: string) {
  return k ? CHELEK[k] : undefined
}
