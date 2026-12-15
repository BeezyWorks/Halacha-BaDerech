/** Sefaria's English HTML → plain text: footnotes dropped, tags removed, entities decoded, spaces collapsed. */
export function englishText(html: unknown): string {
  if (typeof html !== 'string') return ''
  return html
    .replace(/<sup[^>]*class="footnote-marker"[^>]*>.*?<\/sup>/gs, '')
    .replace(/<i[^>]*class="footnote"[^>]*>.*?<\/i>/gs, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

/** A Sefaria English version as the ingest sees it. */
export interface EnglishVersion {
  versionTitle: string
  license?: string
  actualLanguage?: string
  text: unknown
}

const ACCEPTED = /^(Public Domain|CC0|CC-BY|CC-BY-SA|CC-BY-NC|CC-BY-NC-SA)$/

/** Published translations first, then Sefaria's community translation, then wiki ones. */
const rank = (v: EnglishVersion) =>
  /wiki/i.test(v.versionTitle) ? 2 : /community/i.test(v.versionTitle) ? 1 : 0

/** The openly licensed English versions, best first. */
export function usableVersions(versions: EnglishVersion[]): EnglishVersion[] {
  return versions
    .filter((v) => v.actualLanguage === 'en' && ACCEPTED.test(v.license ?? ''))
    .sort((a, b) => rank(a) - rank(b))
}

/**
 * For each segment index, the English from the best version that has it there
 * (and which version that was). Segments no version translates are absent.
 */
export function pickEnglish(
  versions: EnglishVersion[],
): Map<number, { text: string; version: string }> {
  const out = new Map<number, { text: string; version: string }>()
  for (const v of usableVersions(versions)) {
    const segments = Array.isArray(v.text) ? v.text : []
    segments.forEach((seg, i) => {
      if (out.has(i)) return
      const text = englishText(Array.isArray(seg) ? seg.join(' ') : seg)
      if (text) out.set(i, { text, version: v.versionTitle })
    })
  }
  return out
}
