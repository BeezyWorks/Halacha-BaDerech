import { HILCHOS_KEYWORDS } from '../halacha/data/hilchosKeywords'
import { hilchosOf, shortHilchos, type Hilchos } from '../halacha/works'
import { foldWord } from '@/lib/utils/search'
import { hebrewWords } from './normalize'

/** The chelakim (and the Kitzur) whose sections a search lists, in order. */
const CHELAKIM = ['oc', 'yd', 'eh', 'cm', 'kitzur'] as const

export interface HilchosHit {
  chelek: (typeof CHELAKIM)[number]
  /** Its index in `hilchosOf(chelek)`. */
  i: number
  h: Hilchos
}

/** Hebrew words without a leading ו, so "ומזוזה" is "מזוזה". */
const stems = (text: string) =>
  hebrewWords(text).map((w) => (w.length > 2 && w[0] === 'ו' ? w.slice(1) : w))

/** A keyword entry's key against a section title: every word of it, or (with "=") the whole title. */
function keyMatches(key: string, title: string): boolean {
  const words = stems(shortHilchos(title).replace(/^דיני\s+/, ''))
  if (key.startsWith('=')) return stems(key.slice(1)).join(' ') === words.join(' ')
  return stems(key).every((k) => words.includes(k))
}

/** Each section's keywords, from every entry whose key it matches. */
const KEYWORDS: Map<string, string[]> = new Map(
  CHELAKIM.flatMap((c) =>
    hilchosOf(c).map((h, i) => [
      `${c}/${i}`,
      HILCHOS_KEYWORDS.filter(([key]) => keyMatches(key, h.title)).flatMap(([, terms]) => terms),
    ]),
  ),
)

/** Latin words, lowercase, apostrophes dropped (b'chalav → bchalav). */
const latinWords = (text: string) =>
  text
    .toLowerCase()
    .replace(/['’׳`]/g, '')
    .split(/[^a-z0-9]+/)
    .filter(Boolean)

/**
 * How a query word meets a term word: 3 as spelled, 2 across spellings
 * (nida/niddah, though also mourning/morning, hence below 3), 1 as a prefix,
 * 0 not.
 */
function wordScore(q: string, t: string): number {
  if (q === t) return 3
  if (foldWord(q, true) === foldWord(t, true)) return 2
  return t.startsWith(q) || foldWord(t, false).startsWith(foldWord(q, false)) ? 1 : 0
}

/** A query against one term: each query word must meet one of its words; the weakest meeting counts. */
function termScore(query: string[], term: string[]): number {
  let score = 3
  for (const q of query) {
    score = Math.min(score, Math.max(0, ...term.map((t) => wordScore(q, t))))
    if (!score) return 0
  }
  return score
}

/**
 * Sections of halacha a query names: by a Hebrew substring of the title, or by
 * an English name or transliteration ("schita", "nida", "meat and milk"),
 * whole-word matches first, then those the query only begins.
 */
export function searchHilchos(query: string): HilchosHit[] {
  const trimmed = query.trim()
  if (trimmed.length < 2) return []
  const latin = latinWords(trimmed)
  const hebrew = hebrewWords(trimmed).join(' ')
  const scored: (HilchosHit & { score: number })[] = []
  for (const chelek of CHELAKIM) {
    hilchosOf(chelek).forEach((h, i) => {
      const terms = KEYWORDS.get(`${chelek}/${i}`) ?? []
      let score = 0
      if (
        hebrew &&
        (hebrewWords(h.title).join(' ').includes(hebrew) ||
          terms.some((t) => hebrewWords(t).join(' ').includes(hebrew)))
      )
        score = 3
      if (latin.length)
        for (const t of terms) score = Math.max(score, termScore(latin, latinWords(t)))
      if (score) scored.push({ chelek, i, h, score })
    })
  }
  // Stable: within a score, chelek order and then the sections' own order.
  return scored.sort((a, b) => b.score - a.score).map(({ score: _, ...hit }) => hit)
}
