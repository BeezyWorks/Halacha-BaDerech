/**
 * Where each mefaresh sits around the text on a wide screen. Every work has a
 * fixed home per chelek (a flank beside the text, or a column of the band
 * below it), so toggling one never moves the others: a panel whose works are
 * all off simply closes and its neighbours take the room.
 */

/** One panel: the works it shows, in order. */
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

interface Homes {
  right: string[]
  left: string[]
  bottom: string[][]
}

const GRA = ['beurHaGra', 'rabbiAkivaEiger', 'beerHaGolah']

export const HOMES: Record<string, Homes> = {
  oc: {
    right: ['tureiZahav'],
    left: ['magenAvraham'],
    bottom: [['mb', 'biurHalacha'], ['baerHetev', 'shaareiTeshuvah'], GRA],
  },
  yd: {
    right: ['sifteiKohen'],
    left: ['tureiZahav'],
    bottom: [['pitcheiTeshuva', 'baerHetev'], GRA],
  },
  eh: {
    right: ['beitShmuel'],
    left: ['chelkatMechokek'],
    bottom: [['tureiZahav', 'pitcheiTeshuva', 'baerHetev'], GRA],
  },
  cm: {
    right: ['meiratEinayim'],
    left: ['sifteiKohen', 'tureiZahav'],
    bottom: [
      ['ketzotHaChoshen', 'netivotBeurim', 'netivotHidushim'],
      ['urim', 'tumim', 'pitcheiTeshuva', 'baerHetev'],
      GRA,
    ],
  },
}

/** The most columns the band below holds; past it, the last column takes the rest. */
export const MAX_BOTTOM = 3

/** Every work in the order the chelek's chips show them: flanks, then the band. */
export function workOrder(chelek: string): string[] {
  const h = HOMES[chelek]
  return h ? [...h.right, ...h.left, ...h.bottom.flat()] : []
}

/**
 * The panels for the works that are on (`shown`: enabled and with text in this
 * siman). `flanks` false (a narrower screen) moves the flanks into the band,
 * first. A work with no home joins the band's last column.
 */
export function panelsFor(chelek: string, shown: ReadonlySet<string>, flanks: boolean): PanelLayout {
  const h = HOMES[chelek] ?? { right: [], left: [], bottom: [] }
  const homed = new Set(workOrder(chelek))
  const strays = [...shown].filter((w) => !homed.has(w))
  const panel = (id: string, works: string[]): Panel | undefined => {
    const on = works.filter((w) => shown.has(w))
    return on.length ? { id, works: on } : undefined
  }
  const band = [...h.bottom.map((works, i) => ({ id: `bottom${i}`, works }))]
  if (strays.length) {
    if (band.length) band[band.length - 1] = { ...band[band.length - 1], works: [...band[band.length - 1].works, ...strays] }
    else band.push({ id: 'bottom0', works: strays })
  }
  const right = panel('right', h.right)
  const left = panel('left', h.left)
  let bottom = band.map((p) => panel(p.id, p.works)).filter((p): p is Panel => !!p)
  if (!flanks) bottom = [right, left, ...bottom].filter((p): p is Panel => !!p)
  if (bottom.length > MAX_BOTTOM) {
    const keep = bottom.slice(0, MAX_BOTTOM - 1)
    const rest = bottom.slice(MAX_BOTTOM - 1)
    bottom = [...keep, { id: rest[0].id, works: rest.flatMap((p) => p.works) }]
  }
  return flanks ? { right, left, bottom } : { bottom }
}
