/**
 * Where each mefaresh sits around the text on a wide screen. Each work has a
 * fixed priority per chelek; the open ones fill the slots in that order: the
 * right column, the left column, then the band below, split into two and then
 * three columns. So the band opens only once both columns are taken, and a
 * work's place depends only on which works before it are open. Past the last
 * slot, the band's last column takes the rest as tabs.
 */

/** One panel: usually one work; the last panel holds any overflow as tabs. */
export interface Panel {
  id: string
  works: string[]
}

export interface PanelLayout {
  /** Beside the text, on its right (the first, as Hebrew reads). */
  right?: Panel
  /** Beside the text, on its left. */
  left?: Panel
  /** The band below, right to left. */
  bottom: Panel[]
}

const GRA = ['beurHaGra', 'rabbiAkivaEiger', 'beerHaGolah']

/** Which work gets the first free slot, per chelek. */
export const PRIORITY: Record<string, string[]> = {
  oc: ['tureiZahav', 'magenAvraham', 'mb', 'biurHalacha', 'baerHetev', 'shaareiTeshuvah', ...GRA],
  yd: ['sifteiKohen', 'tureiZahav', 'pitcheiTeshuva', 'baerHetev', ...GRA],
  eh: ['beitShmuel', 'chelkatMechokek', 'tureiZahav', 'pitcheiTeshuva', 'baerHetev', ...GRA],
  cm: [
    'meiratEinayim',
    'sifteiKohen',
    'tureiZahav',
    'ketzotHaChoshen',
    'netivotBeurim',
    'netivotHidushim',
    'urim',
    'tumim',
    'pitcheiTeshuva',
    'baerHetev',
    ...GRA,
  ],
}

/** The most columns the band below holds. */
export const MAX_BOTTOM = 3

/** The chelek's works in priority order (what the chips show). */
export const workOrder = (chelek: string): string[] => PRIORITY[chelek] ?? []

/**
 * The panels for the open works (`shown`: enabled and with text in this
 * siman). `flanks` false (a narrower screen) has no columns beside the text,
 * so the band fills first.
 */
export function panelsFor(
  chelek: string,
  shown: ReadonlySet<string>,
  flanks: boolean,
): PanelLayout {
  const order = workOrder(chelek)
  const open = [
    ...order.filter((w) => shown.has(w)),
    ...[...shown].filter((w) => !order.includes(w)),
  ]
  const queue = [...open]
  const right = flanks && queue.length ? { id: 'right', works: [queue.shift()!] } : undefined
  const left = flanks && queue.length ? { id: 'left', works: [queue.shift()!] } : undefined
  const bottom: Panel[] = []
  while (queue.length) {
    const last = bottom.length === MAX_BOTTOM - 1
    bottom.push({ id: `bottom${bottom.length}`, works: last ? queue.splice(0) : [queue.shift()!] })
  }
  return flanks ? { right, left, bottom } : { bottom }
}
