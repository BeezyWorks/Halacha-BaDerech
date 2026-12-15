import { loadContent } from '../reader/services/contentRepository'
import { hebrewWords, indexForms, shardOf } from './normalize'

type Shard = Record<string, number[]>

const loadShard = (sefer: string, key: string) => loadContent<Shard>(`search/${sefer}/${key}.json`)

/** Words of a query worth looking up: two letters or more (one letter is a numeral or a clitic). */
export const queryWords = (query: string) => hebrewWords(query).filter((w) => w.length >= 2)

/**
 * The unit ids of a sefer containing every query word: whole words, except
 * the last, which may still be being typed and matches as a prefix. Words are
 * matched as the index holds them, with and without leading clitics, so כירה
 * finds בכירה but not מכירה.
 */
export function matchIds(
  words: readonly string[],
  shards: ReadonlyMap<string, Shard | null>,
): number[] {
  let result: Set<number> | undefined
  words.forEach((word, i) => {
    const shard = shards.get(shardOf(word)) ?? {}
    const ids = new Set<number>()
    if (i === words.length - 1) {
      for (const [key, list] of Object.entries(shard))
        if (key.startsWith(word)) list.forEach((id) => ids.add(id))
    } else {
      shard[word]?.forEach((id) => ids.add(id))
    }
    result = result ? new Set([...result].filter((id) => ids.has(id))) : ids
  })
  return [...(result ?? [])].sort((a, b) => a - b)
}

/** Searches one sefer's text. */
export async function searchSefer(sefer: string, words: readonly string[]): Promise<number[]> {
  if (!words.length) return []
  const keys = [...new Set(words.map(shardOf))]
  const loaded = await Promise.all(keys.map((k) => loadShard(sefer, k)))
  return matchIds(words, new Map(keys.map((k, i) => [k, loaded[i]])))
}

const NIKUD = /[֑-ׇ]/g
const FINALS: Record<string, string> = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' }
const fold = (w: string) => w.replace(/[׳״"'`]/g, '').replace(/[ךםןףץ]/g, (c) => FINALS[c])

export interface Snippet {
  before: string
  match: string
  after: string
}

/** A window of `text` around the first word matching the query (as the index would), the word itself apart. */
export function snippet(text: string, words: readonly string[], width = 70): Snippet {
  const plain = text.replace(NIKUD, '')
  const last = words.length - 1
  const re = /[א-ת׳״"']+/g
  for (let m = re.exec(plain); m; m = re.exec(plain)) {
    const forms = indexForms(fold(m[0]))
    const hit = words.some((w, i) => forms.some((f) => (i === last ? f.startsWith(w) : f === w)))
    if (hit) {
      const start = Math.max(0, m.index - width)
      const end = Math.min(plain.length, m.index + m[0].length + width * 1.5)
      return {
        before: `${start > 0 ? '…' : ''}${plain.slice(start, m.index)}`,
        match: m[0],
        after: `${plain.slice(m.index + m[0].length, end)}${end < plain.length ? '…' : ''}`,
      }
    }
  }
  return {
    before: plain.slice(0, width * 2),
    match: '',
    after: plain.length > width * 2 ? '…' : '',
  }
}
