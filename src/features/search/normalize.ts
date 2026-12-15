/**
 * Hebrew normalization shared by the search index (scripts/build-search.mjs)
 * and the query, so both sides agree: nikud and te'amim removed, final
 * letters made regular, geresh/gershayim and quotes dropped (ש״ע → שע).
 */

const FINALS: Record<string, string> = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' }

/** Letters a word can carry in front of it (and, the, in, to, as, that). Not מ: מכירה is not "from כירה" often enough. */
const CLITICS = new Set(['ו', 'ה', 'ב', 'ל', 'כ', 'ש'])

/** Words of a Hebrew text, normalized. Anything that isn't a Hebrew letter separates words, except gershayim inside one. */
export function hebrewWords(text: string): string[] {
  const clean = text
    .replace(/[֑-ֽֿ-ׇ]/g, '')
    .replace(/[׳״"'`׳״]/g, '')
    .replace(/[ךםןףץ]/g, (c) => FINALS[c])
  return clean.match(/[א-ת]+/g) ?? []
}

/**
 * A word and its forms without leading clitics, keeping at least three
 * letters: בכירה → כירה; a second one only after ו or ש, which come first
 * (ובשבת → בשבת → שבת, but בכירה stops at כירה).
 */
export function indexForms(word: string): string[] {
  const forms = [word]
  if (word.length <= 3 || !CLITICS.has(word[0])) return forms
  const once = word.slice(1)
  forms.push(once)
  if (
    (word[0] === 'ו' || word[0] === 'ש') &&
    once.length > 3 &&
    CLITICS.has(once[0]) &&
    once[0] !== word[0]
  )
    forms.push(once.slice(1))
  return forms
}

const LETTERS = 'אבגדהוזחטיכלמנסעפצקרשת'

/** The index shard a normalized word lives in: its first two letters, spelled in Latin for file names. */
export function shardOf(word: string): string {
  return [...word.slice(0, 2)].map((c) => String.fromCharCode(97 + LETTERS.indexOf(c))).join('')
}

/** A unit's id in the index: siman × 1000 + its number (seif, or seif katan in the Mishna Berura). */
export const unitId = (siman: number, n: number) => siman * 1000 + n
export const fromUnitId = (id: number) => ({ siman: Math.floor(id / 1000), n: id % 1000 })
