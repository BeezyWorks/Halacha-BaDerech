import { buildRuns, commentKey, visibleAnchors } from '../reader/engine/segments'
import type { Run } from '../reader/engine/types'
import { workStyle } from './colors'
import type { Comment, Unit } from './content/types'

const NIKUD = /[\u0591-\u05C7]/g

/** Drops nikud and taamim from runs (after they are cut, so the offsets they were cut at still held). */
export const withoutNikud = (runs: Run[]): Run[] =>
  runs.map((r) => ({ ...r, text: r.text.replace(NIKUD, '') }))

/** The runs of a Shulchan Aruch / Kitzur seif: hagah set apart, enabled nosei keilim highlighted
 * (each in its work's color). */
export function seifRuns(
  unit: Unit,
  enabled: ReadonlySet<string>,
  comments: ReadonlyMap<string, Comment>,
): Run[] {
  const spans = unit.anchors?.length
    ? visibleAnchors(
        unit,
        (work) => (enabled.has(work) ? workStyle(work) : undefined),
        (a) => comments.get(commentKey(a.work, unit.n, a.sk))?.label,
      )
    : []
  return buildRuns(unit.text, unit.marks, spans)
}
