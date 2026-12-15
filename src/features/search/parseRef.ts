import { isCovered } from '../halacha/coverage'
import { SEFER_KEYWORDS, parseSimanNumber } from '../halacha/search/searchSimanim'
import type { SeifLocation } from '../halacha/types'
import { normalize } from '@/lib/utils/search'

/** The sefer a name refers to: an exact keyword first ("ערוה״ש או״ח" over "או״ח"), else the first whose keyword starts with it. */
function seferNamed(name: string): string | undefined {
  const q = normalize(name)
  if (!q) return undefined
  const entries = Object.entries(SEFER_KEYWORDS)
  return (
    entries.find(([, words]) => words.some((w) => normalize(w) === q))?.[0] ??
    entries.find(([, words]) => words.some((w) => normalize(w).startsWith(q)))?.[0]
  )
}

/** "או״ח רנג ב", "oc 253 2", "מ״ב שכח" → a location to go to (seif 1 when none is given), if the siman exists. */
export function parseRef(query: string): SeifLocation | undefined {
  const words = query.trim().split(/\s+/).filter(Boolean)
  const tries: [string[], number | undefined, number | undefined][] = []
  if (words.length >= 3)
    tries.push([
      words.slice(0, -2),
      parseSimanNumber(words[words.length - 2]),
      parseSimanNumber(words[words.length - 1]),
    ])
  if (words.length >= 2)
    tries.push([words.slice(0, -1), parseSimanNumber(words[words.length - 1]), 1])
  for (const [name, siman, seif] of tries) {
    if (siman === undefined || seif === undefined) continue
    const sefer = seferNamed(name.join(' '))
    if (sefer && isCovered(sefer, siman)) return { sefer, siman, seif }
  }
  return undefined
}
