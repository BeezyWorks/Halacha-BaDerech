import { formatGematriya } from '@beezyworks/design'

import type { Comment, SimanBundle, Unit } from '../content/types'

/** One siman laid out as a page: the seifim with every work's anchors, and every work's comments. */
export interface PageData {
  /** The Shulchan Aruch bundle: seif sheets, bookmarks and notes attach to it. */
  bundle: SimanBundle
  units: Unit[]
  comments: Record<string, Comment[]>
}

const DASH = /^\s*[–—-]\s*/

/** A seif katan of the Mishna Berura as a comment on its seif: its DH split off its text. */
export function mbComment(sk: Unit): Comment {
  const dh = sk.dh && sk.text.startsWith(sk.dh) ? sk.dh : undefined
  return {
    seif: sk.saSeif ?? 0,
    sk: sk.n,
    label: sk.n ? formatGematriya(sk.n) : '',
    dh,
    text: dh ? sk.text.slice(dh.length).replace(DASH, '') : sk.text,
  }
}

/**
 * The Shulchan Aruch's siman with the Mishna Berura as two more sets of nosei
 * keilim (the MB and the Biur Halacha): the MB bundle's `base` is the same
 * Orach Chaim text, so its anchors join the seif's own.
 */
export function mergePage(sa: SimanBundle, mb?: SimanBundle): PageData {
  if (!mb?.base) return { bundle: sa, units: sa.seifim, comments: sa.commentary }
  const extra = new Map(mb.base.map((u) => [u.n, u]))
  const units = sa.seifim.map((u) => {
    const b = extra.get(u.n)
    if (!b?.anchors?.length || b.text !== u.text) return u
    return { ...u, anchors: [...(u.anchors ?? []), ...b.anchors].sort((x, y) => x.at - y.at) }
  })
  return {
    bundle: sa,
    units,
    comments: { ...sa.commentary, mb: mb.seifim.map(mbComment), ...mb.commentary },
  }
}
